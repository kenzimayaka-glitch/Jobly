import {NextRequest,NextResponse} from "next/server";
import {adminClient,ensureUser,getAuthUser} from "@/lib/server-auth";

type Context={params:Promise<{id:string}>};
const response=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
async function booking(request:NextRequest,ctx:Context,write:boolean){
  try{
    const auth=await getAuthUser(request);
    if(!auth)return response({error:"SESSION"},401);
    const {id}=await ctx.params;
    if(!/^[a-zA-Z0-9_-]{1,160}$/.test(id))return response({error:"EVENT"},400);
    let action="READ";
    if(write){
      const body=await request.json().catch(()=>null);
      if(!body||Object.keys(body).length!==1||!["REGISTER","CANCEL"].includes(body.action))return response({error:"ACTION"},400);
      action=body.action;
    }
    const db=adminClient(),actor=await ensureUser(db,auth);
    const {data,error}=await db.rpc("jobly_event_booking",{p_event:id,p_actor:actor.id,p_action:action});
    if(error||!data)return response({error:"UNAVAILABLE"},503);
    if(data.error==="FORBIDDEN")return response({error:data.error},403);
    if(data.error==="UNAVAILABLE")return response({error:data.error},404);
    if(data.error)return response({error:data.error},409);
    return response(data);
  }catch{return response({error:"UNAVAILABLE"},503);}
}
export function GET(request:NextRequest,ctx:Context){return booking(request,ctx,false);}
export function POST(request:NextRequest,ctx:Context){return booking(request,ctx,true);}
