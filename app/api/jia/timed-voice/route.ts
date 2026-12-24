import {NextRequest,NextResponse} from "next/server";
import {getAuthUser} from "@/lib/server-auth";

import {isVoiceLanguage} from "@/lib/jia/voiceProfiles";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store"};
const reply=(status:number)=>NextResponse.json({ok:false},{status,headers});
let active=0;
export async function POST(request:NextRequest){
 try{
  const auth=await getAuthUser(request);if(!auth)return reply(401);
  if(request.headers.get("origin")&&request.headers.get("origin")!==request.nextUrl.origin)return reply(403);
  if(!request.headers.get("content-type")?.startsWith("application/json"))return reply(415);
  // Bounded streaming body, even when Content-Length is omitted.
  const reader=request.body?.getReader();if(!reader)return reply(400);
  let bytes=0;const chunks:Uint8Array[]=[];
  try{while(true){const x=await reader.read();if(x.done)break;bytes+=x.value.byteLength;if(bytes>8192){await reader.cancel();return reply(413);}chunks.push(x.value);}}finally{reader.releaseLock();}
  let input:unknown;try{input=JSON.parse(Buffer.concat(chunks).toString("utf8"));}catch{return reply(400);}
  if(!input||typeof input!=="object")return reply(400);
  const {text,lang}=input as {text?:unknown;lang?:unknown};
  if(typeof text!=="string"||!text.trim()||text.includes("\0")||Buffer.byteLength(text,"utf8")>2048||!isVoiceLanguage(lang))return reply(400);
  if(process.env.NEXT_PUBLIC_JOBLY_EDGE==="1")return NextResponse.json({local:true},{headers});
  const {synthesizeTimedVoice,resolveTimedVoiceBinary}=await import("@/lib/jia/serverTimedVoice");
  const binary=resolveTimedVoiceBinary();if(!binary)return reply(503);
  if(active>=2)return reply(429);active++;
  try{return NextResponse.json(await synthesizeTimedVoice(binary,text,lang,request.signal),{headers});}
  finally{active--;}
 }catch{return reply(503);}
}
