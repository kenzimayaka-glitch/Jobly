import type { SupabaseClient } from "@supabase/supabase-js";

export const PRIVATE_PHOTO_BUCKET = "profile-photos-private";
export const LEGACY_PHOTO_BUCKET = "profile-photos";
export const PHOTO_SELECT = "id,authUserId,profilePhotoStoragePath,profilePhotoVisibility,profilePhotoConsentAt,profilePhotoUrl";
export const PHOTO_HEADERS = {"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
export type PhotoRow = {id:string;authUserId:string|null;profilePhotoStoragePath:string|null;profilePhotoVisibility:string;profilePhotoConsentAt:string|null;profilePhotoUrl:string|null};
export function photoLocation(value:unknown,owner:unknown) {
 if(typeof value!=="string"||typeof owner!=="string"||!/^[0-9a-f-]{36}$/i.test(owner))return null;
 const legacy=value.startsWith("legacy:"), path=legacy?value.slice(7):value;
 if(!path.startsWith(owner+"/")||path.length>512)return null;
 const tail=path.slice(owner.length+1);
 if(legacy){
  if(!/^[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*$/.test(tail)||tail.split("/").some(x=>x==="."||x===".."))return null;
 }else if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/i.test(tail))return null;
 return {bucket:legacy?LEGACY_PHOTO_BUCKET:PRIVATE_PHOTO_BUCKET,path,legacy};
}
export function publicPhotoUrl(id:unknown){
 return typeof id==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(id)?"/api/auth/profile-photo?userId="+id:null;
}
export function publicPhotoAllowed(row:PhotoRow){
 const loc=photoLocation(row.profilePhotoStoragePath,row.authUserId);
 return !!loc&&!loc.legacy&&row.profilePhotoVisibility==="PUBLIC"&&!!row.profilePhotoConsentAt&&!!publicPhotoUrl(row.id)&&row.profilePhotoUrl===publicPhotoUrl(row.id);
}
export async function requirePrivatePhotoBucket(db:SupabaseClient,bucket:string){
 const r=await db.storage.getBucket(bucket);
 if(r.error||r.data?.public!==false)throw Error("Photo storage must be private");
}
export async function ownerPhotoUrls(db:SupabaseClient,row:PhotoRow){
 const loc=photoLocation(row.profilePhotoStoragePath,row.authUserId);
 const visibility=publicPhotoAllowed(row)?"PUBLIC":"PRIVATE";
 if(!loc)return {url:null,heroUrl:null,visibility,hasPhoto:false,legacy:false};
 await requirePrivatePhotoBucket(db,loc.bucket);
 const r=await db.storage.from(loc.bucket).createSignedUrl(loc.path,60);
 const url=r.error?null:r.data?.signedUrl??null;
 // The optional derivative must never invalidate a successfully signed original.
 // A missing original, owner mismatch or public bucket still fails closed.
 let heroUrl:string|null=null;
 if(url&&!loc.legacy){
  try{
   const hero=await db.storage.from(loc.bucket).createSignedUrl(loc.path+".hero.png",60);
   if(!hero.error)heroUrl=hero.data?.signedUrl??null;
  }catch{ /* The owner can still display the unmodified source. */ }
 }
 return {url,heroUrl,visibility,hasPhoto:!!url,legacy:loc.legacy};
}
