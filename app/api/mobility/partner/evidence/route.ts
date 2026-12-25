import { NextRequest,NextResponse } from "next/server";
import { adminClient,authUser,ensureUser } from "../../../../../lib/mobilityB4Server";
import { assignmentFolder,evidenceFile,evidenceBytes } from "../../../../../lib/mobilityDesk";

const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
async function handle(req:NextRequest){
  try{
    const auth=await authUser(req);
    if(!auth)return reply({message:"Session requise."},401);
    const db=adminClient();
    const user=await ensureUser(db,auth);
    const gate=await db.from("MobilityServiceProvider").select("id")
      .eq("userId",user.id).eq("providerType","FINANCE").eq("kycStatus","VERIFIED").eq("status","ACTIVE").maybeSingle();
    if(gate.error)throw Error();
    if(!gate.data)return reply({message:"Accès réservé."},403);
    const assignment=req.nextUrl.searchParams.get("assignment")||"";
    const provider=gate.data.id;
    let prefix:string;
    try{prefix=assignmentFolder(provider,assignment)}catch{return reply({message:"Référence invalide."},400)}
    const row=await db.from("MobilityProviderAssignment")
      .select("id,status,MobilityProviderService!inner(serviceType,providerId)")
      .eq("id",assignment).eq("providerId",provider)
      .eq("MobilityProviderService.providerId",provider).eq("MobilityProviderService.serviceType","FINANCING")
      .in("status",["ACCEPTED","IN_PROGRESS","COMPLETED"]).maybeSingle();
    if(row.error)throw Error();
    if(!row.data)return reply({message:"Dossier indisponible."},404);
    const bucket="mobility-provider-documents";
    const info=await db.storage.getBucket(bucket);
    if(info.error||info.data?.public!==false)throw Error();
    const storage=db.storage.from(bucket);
    const slot=req.nextUrl.searchParams.get("slot");
    if(slot===null&&req.method==="GET"){
      const list=await storage.list(prefix,{limit:4});
      if(list.error)throw Error();
      return reply({assignment,slots:(list.data??[]).map(f=>f.name).filter(name=>/^[123][.]jpg$/.test(name)).map(name=>Number(name[0]))});
    }
    const name=evidenceFile(slot);
    if(!name)return reply({message:"Emplacement invalide."},400);
    const path=prefix+"/"+name;
    if(req.method==="GET"){
      const file=await storage.download(path);
      if(file.error||!file.data||file.data.size>1048576)return reply({message:"Pièce indisponible."},404);
      return reply({assignment,slot,jpeg:Buffer.from(await file.data.arrayBuffer()).toString("base64")});
    }
    if(row.data.status==="COMPLETED")return reply({message:"Dossier clôturé."},409);
    if(req.method==="DELETE"){
      const deletion=await storage.remove([path]);
      if(deletion.error)throw Error();
      return reply({assignment,slot,removed:true});
    }
    const announced=req.headers.get("content-length");
    const limit=1400000;
    if(announced!==null&&(!/^[0-9]+$/.test(announced)||Number(announced)>limit))return reply({message:"Taille invalide."},413);
    if(!req.body)return reply({message:"Image requise."},422);
    const stream=req.body.getReader();
    const chunks:Uint8Array[]=[];
    let size=0;
    try{
      while(true){
        const part=await stream.read();
        if(part.done)break;
        size+=part.value.byteLength;
        if(size>limit){
          await stream.cancel();
          return reply({message:"Taille invalide."},413);
        }
        chunks.push(part.value);
      }
    }finally{stream.releaseLock()}
    if(announced!==null&&size!==Number(announced))return reply({message:"Corps incomplet."},400);
    let image:unknown;
    try{image=JSON.parse(Buffer.concat(chunks).toString("utf8"))?.jpeg}
    catch{return reply({message:"Image requise."},422)}
    const bytes=evidenceBytes(image);
    if(!bytes)return reply({message:"Image requise."},422);
    const stored=await storage.upload(path,bytes,{contentType:"image/jpeg",upsert:false,cacheControl:"0"});
    if(stored.error)return reply({message:"Dépôt non confirmé. Actualisez."},409);
    return reply({assignment,slot,stored:true},201);
  }catch{return reply({message:"Dossier inaccessible."},503)}
}
export async function GET(req:NextRequest){return handle(req)}
export async function POST(req:NextRequest){return handle(req)}
export async function DELETE(req:NextRequest){return handle(req)}
