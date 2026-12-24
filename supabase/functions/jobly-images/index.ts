import {transform} from "./codec.ts";
Deno.serve(async req=>{
 const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 const fail=(status:number)=>new Response(null,{status});
 if(!key||req.headers.get("authorization")!=="Bearer "+key)return fail(403);
 if(req.method!=="POST"||!req.body)return fail(405);
 const mime=req.headers.get("content-type")||"";
 if(!["image/png","image/jpeg","image/webp","image/svg+xml"].includes(mime))return fail(415);
 const limit=(mime==="image/png"?10:5)*1024*1024;
 if(Number(req.headers.get("content-length"))>limit)return fail(413);
 try{
  let size=0;
  const chunks:Uint8Array[]=[];
  for await(const chunk of req.body){size+=chunk.length;if(size>limit)return fail(413);chunks.push(chunk)}
  const input=new Uint8Array(size);let offset=0;
  for(const chunk of chunks){input.set(chunk,offset);offset+=chunk.length}
  const out=await transform(input,mime);
  return new Response(out,{headers:{"Cache-Control":"private, no-store","content-type":mime==="image/svg+xml"?"image/jpeg":mime}});
 }catch{return fail(422)}
});
