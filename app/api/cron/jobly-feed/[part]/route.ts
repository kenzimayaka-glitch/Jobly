import {timingSafeEqual} from "node:crypto";
import {adminClient} from "@/lib/server-auth";
import {collectMarkets} from "@/lib/joblyPublisherFeed";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
export async function GET(request:Request,context:{params:Promise<{part:string}>}){
 const secret=process.env.CRON_SECRET;
 const header=Buffer.from(request.headers.get("authorization")||"");
 const target=Buffer.from("Bearer "+secret);
 if(!secret||process.env.VERCEL_ENV!=="production"||target.length!==header.length||!timingSafeEqual(header,target))
   return Response.json({ok:false},{status:401});
 const {part}=await context.params;
 if(!/^[0-3]$/.test(part))return Response.json({ok:false},{status:400});
 try{
   const result=await collectMarkets(adminClient(),Number(part));
   return Response.json(result,{headers:{"cache-control":"no-store"}});
 }catch{return Response.json({ok:false},{status:503})}
}
