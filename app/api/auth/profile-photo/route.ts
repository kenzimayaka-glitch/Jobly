import { NextRequest, NextResponse } from "next/server";
import { adminClient, getAuthUser } from "../../../../lib/server-auth";
import crypto from "node:crypto";
import { normalizeProfileImage, ProfileImageError } from "@/lib/b5-profile-image";
import { PHOTO_SELECT, PHOTO_HEADERS, PRIVATE_PHOTO_BUCKET, photoLocation, publicPhotoUrl, publicPhotoAllowed, ownerPhotoUrls, requirePrivatePhotoBucket, type PhotoRow } from "@/lib/profile-photo-privacy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:PHOTO_HEADERS});
const fail=(message:string,status:number)=>json({message},status);
async function own(db:ReturnType<typeof adminClient>,id:string){
 const r=await db.from("User").select(PHOTO_SELECT).eq("authUserId",id).maybeSingle();
 if(r.error)throw Error("Photo profile unavailable");
 return r.data as PhotoRow|null;
}
function compare(query:any,row:PhotoRow){
 for(const key of ["profilePhotoStoragePath","profilePhotoVisibility","profilePhotoConsentAt","profilePhotoUrl"] as const){
  query=row[key]===null?query.is(key,null):query.eq(key,row[key]);
 }
 return query;
}
export async function GET(request:NextRequest){
 try{
  const id=request.nextUrl.searchParams.get("userId");
  const db=adminClient();
  if(id!==null){
   if(!publicPhotoUrl(id))return fail("Photo introuvable.",404);
   const r=await db.from("User").select(PHOTO_SELECT).eq("id",id).maybeSingle();
   const row=r.data as PhotoRow|null;
   if(r.error)return fail("Photo indisponible.",503);
   if(!row||!publicPhotoAllowed(row))return fail("Photo introuvable.",404);
   const loc=photoLocation(row.profilePhotoStoragePath,row.authUserId)!;
   await requirePrivatePhotoBucket(db,loc.bucket);
   const image=await db.storage.from(loc.bucket).download(loc.path);
   if(image.error||!image.data)return fail("Photo introuvable.",404);
   const mime=loc.path.endsWith(".jpg")?"image/jpeg":loc.path.endsWith(".png")?"image/png":"image/webp";
   if(image.data.size>5*1024*1024||image.data.type!==mime)return fail("Photo indisponible.",503);
   // Never redirect a public visitor to a bearer URL. Re-check live consent
   // after downloading, so replacement/revocation wins over a stale read.
   const current=await db.from("User").select(PHOTO_SELECT).eq("id",id).maybeSingle();
   if(current.error)return fail("Photo indisponible.",503);
   const latest=current.data as PhotoRow|null;
   if(!latest||!publicPhotoAllowed(latest)||latest.profilePhotoStoragePath!==row.profilePhotoStoragePath||latest.profilePhotoConsentAt!==row.profilePhotoConsentAt)return fail("Photo introuvable.",404);
   return new NextResponse(await image.data.arrayBuffer(),{headers:{...PHOTO_HEADERS,"Content-Type":mime,"Content-Disposition":"inline"}});
  }
  const auth=await getAuthUser(request);if(!auth)return fail("Session requise.",401);
  const row=await own(db,auth.id);if(!row)return fail("Profil JOBLY introuvable.",404);
  return json({ok:true,...await ownerPhotoUrls(db,row)});
 }catch{return fail("Photo indisponible.",503);}
}
export async function PATCH(request:NextRequest){
 try{
  const auth=await getAuthUser(request);if(!auth)return fail("Session requise.",401);
  const body=await request.json().catch(()=>null);
  if(!body||!["PRIVATE","PUBLIC"].includes(body.visibility))return fail("Choix de visibilité invalide.",400);
  const db=adminClient(),row=await own(db,auth.id);
  if(!row)return fail("Profil JOBLY introuvable.",404);
  const publish=body.visibility==="PUBLIC",loc=photoLocation(row.profilePhotoStoragePath,auth.id);
  const url=publicPhotoUrl(row.id);
  if(publish&&body.consent!==true)return fail("Consentement explicite requis.",400);
  if(publish&&(!loc||loc.legacy||!url))return fail("Importez une nouvelle photo avant publication.",409);
  if(publish&&loc){
   await requirePrivatePhotoBucket(db,loc.bucket);
   const exists=await db.storage.from(loc.bucket).createSignedUrl(loc.path,60);
   if(exists.error||!exists.data)return fail("Photo source introuvable.",409);
  }
  const payload={profilePhotoVisibility:publish?"PUBLIC":"PRIVATE",profilePhotoConsentAt:publish?new Date().toISOString():null,profilePhotoUrl:publish?url:null,updatedAt:new Date().toISOString()};
  const saved=await compare(db.from("User").update(payload).eq("id",row.id).eq("authUserId",auth.id),row).select(PHOTO_SELECT).maybeSingle();
  if(saved.error||!saved.data)return fail("Modification non confirmée. Rechargez le profil.",409);
  return json({ok:true,...await ownerPhotoUrls(db,saved.data as PhotoRow)});
 }catch{return fail("Impossible de modifier la visibilité.",503);}
}
export async function POST(request:NextRequest){
 try{
  const auth=await getAuthUser(request);if(!auth)return fail("Session requise.",401);
  const form=await request.formData().catch(()=>null);if(!form)return fail("Formulaire invalide.",400);
  const kind=form.get("kind")==="hero"?"hero":"profile";
  const file=form.get("photo");if(!(file instanceof File))return fail("Photo manquante.",400);
  if(file.size>(kind==="hero"?10:5)*1024*1024)return fail("Image trop volumineuse.",413);
  const image=await normalizeProfileImage(new Uint8Array(await file.arrayBuffer()),file.type,kind);
  const db=adminClient();await requirePrivatePhotoBucket(db,PRIVATE_PHOTO_BUCKET);
  const row=await own(db,auth.id);if(!row)return fail("Profil JOBLY introuvable.",404);
  const loc=photoLocation(row.profilePhotoStoragePath,auth.id);
  if(kind==="hero"&&(!loc||loc.legacy))return fail("Importez une nouvelle photo source.",409);
  const path=kind==="hero"?loc!.path+".hero.png":auth.id+"/"+crypto.randomUUID()+"."+image.extension;
  const storage=db.storage.from(PRIVATE_PHOTO_BUCKET);
  const up=await storage.upload(path,image.bytes,{contentType:image.mime,upsert:false,cacheControl:"0"});
  if(up.error&&!(kind==="hero"&&/already exists|duplicate/i.test(up.error.message)))return fail("Impossible d'enregistrer la photo.",503);
  if(kind==="hero"){
   const current=await own(db,auth.id);
   if(current?.profilePhotoStoragePath!==row.profilePhotoStoragePath){
    if(!up.error)await storage.remove([path]);
    return fail("La photo source a changé.",409);
   }
   const signed=await storage.createSignedUrl(path,60);
   if(signed.error||!signed.data)return fail("Visuel non confirmé.",503);
   return json({ok:true,url:signed.data.signedUrl});
  }
  // Every new photo is private, even if the previous photo was public.
  // Only PATCH with explicit consent may publish the current normalized image.
  const payload={profilePhotoStoragePath:path,profilePhotoUrl:null,profilePhotoVisibility:"PRIVATE",profilePhotoConsentAt:null,updatedAt:new Date().toISOString()};
  const saved=await compare(db.from("User").update(payload).eq("id",row.id).eq("authUserId",auth.id),row).select(PHOTO_SELECT).maybeSingle();
  if(saved.error||saved.data?.profilePhotoStoragePath!==path){
   const current=await own(db,auth.id);
   if(!current||current.profilePhotoStoragePath!==path){
    const cleanup=await storage.remove([path]);
    return fail(cleanup.error?"Enregistrement non confirmé ; nettoyage à vérifier.":"La photo n'a pas été enregistrée.",409);
   }
   return json({ok:true,...await ownerPhotoUrls(db,current)});
  }
  return json({ok:true,...await ownerPhotoUrls(db,saved.data as PhotoRow)});
 }catch(error){
  if(error instanceof ProfileImageError)return fail(error.message,error.status);
  return fail("Impossible d'enregistrer la photo.",503);
 }
}
