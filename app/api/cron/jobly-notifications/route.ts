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
 const db=adminClient();const results:Record<string,unknown>={enabled:true};
 const reminders=await db.rpc("jobly_due_notification_reminders",{p_limit:40});
 results.reminders=reminders.error?{failed:true}:reminders.data;
 const [matching,push]=await Promise.allSettled([runMatchNotifications(db),runPushNotifications(db,req.headers.get("x-vercel-oidc-token"))]);
 results.matching=matching.status==="fulfilled"?matching.value:{failed:true};
 results.push=push.status==="fulfilled"?push.value:{failed:true};
 return NextResponse.json(results);
}

// Temporary isolated emulator check. No queue, caller-selected recipients or database operations.
export async function POST(req:Request){
 const {emulatorOnlyProbe}=await import("@/lib/jobly-fcm-wif");
 return emulatorOnlyProbe(req);
}
