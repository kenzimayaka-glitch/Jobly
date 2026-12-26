import { NextResponse } from "next/server";
import { adminClient } from "@/lib/server-auth";
import { runMatchNotifications,runPushNotifications } from "@/lib/jobly-notification-worker";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
export async function GET(req:Request){
 const secret=process.env.JOBLY_NOTIFICATIONS_CRON_SECRET||process.env.CRON_SECRET;
 const allowed=[secret,process.env.CRON_SECRET].filter(Boolean).map(value=>`Bearer ${value}`);
 if(!allowed.length||!allowed.includes(req.headers.get("authorization")||""))return new NextResponse("Unauthorized",{status:401});
 if(process.env.JOBLY_NOTIFICATIONS_ENABLED!=="true")return NextResponse.json({enabled:false});
 const start=Date.now(),db=adminClient();
 const results:Record<string,unknown>={enabled:true};
 try{
   const reminders=await db.rpc("jobly_due_notification_reminders",{p_limit:40});
   results.reminders=reminders.error?{failed:true}:reminders.data;
 }catch{results.reminders={failed:true};}
 // Include freshly detected matches in this delivery cycle. Reserve time
 // for the identity exchange, FCM and lease updates before the 60 s cap.
 try{results.matching=await runMatchNotifications(db,start+18000);}
 catch{results.matching={failed:true};}
 try{results.push=await runPushNotifications(db,req.headers.get("x-vercel-oidc-token"),start+55000);}
 catch{results.push={failed:true};}
 return NextResponse.json(results,{headers:{"Cache-Control":"private, no-store"}});
}
