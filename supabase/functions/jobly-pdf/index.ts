import {readJoblyPdf} from "./pdf.ts";
const limit=12*1024*1024;
const reply=(status:number,body:unknown=null)=>Response.json(body,{status,headers:{"cache-control":"private, no-store"}});
Deno.serve(async request=>{
  const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(!key||request.headers.get("authorization")!=="Bearer "+key)return reply(403);
  if(request.method!=="POST")return reply(405);
  if(!request.body||request.headers.get("content-type")!=="application/pdf")return reply(415);
  if(Number(request.headers.get("content-length"))>limit)return reply(413);
  try{
    const chunks:Uint8Array[]=[];
    let size=0;
    for await(const chunk of request.body){
      size+=chunk.length;
      if(size>limit)return reply(413);
      chunks.push(chunk);
    }
    const bytes=new Uint8Array(size);
    let offset=0;
    for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length}
    return reply(200,await readJoblyPdf(bytes,request.headers.get("x-jobly-photo")==="1"));
  }catch{return reply(422)}
});
