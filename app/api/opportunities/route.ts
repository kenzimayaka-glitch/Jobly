import { NextRequest, NextResponse } from "next/server";
import { adminClient, ensureUser, getAuthUser } from "../../../lib/server-auth";
import { enforceApiRateLimit } from "../../../lib/server-security";
// Expressed interest affects ordering only. Keep match percentages and their
// explanations independent of each person's history.
const feedbackOrder = new Map([["INTERESTED", 0], ["APPLIED", 2], ["NOT_RELEVANT", 3]]);
const feedbackPrefix = "OPPORTUNITY_FEEDBACK_";
const privateHeaders = { "Cache-Control": "private, no-store" };

function n(v:any){return String(v||"").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")}
export async function GET(req:NextRequest){
 try{const auth=await getAuthUser(req);if(!auth)return NextResponse.json({message:"Session requise."},{status:401});const sb=adminClient();const readLimit=await enforceApiRateLimit(req,sb,{scope:"opportunities-read",identity:`user:${auth.id}`,accountWindows:[{limit:20,windowSeconds:60},{limit:240,windowSeconds:3600}],ipWindows:[{limit:120,windowSeconds:60},{limit:900,windowSeconds:3600}],requireIp:true});if(readLimit)return readLimit;const u=await ensureUser(sb,auth);
 const [p,e,j,history]=await Promise.all([sb.from("Profile").select("targetRoles,targetCities,contractPreferences,remotePreference,preferredSectors").eq("userId",u.id).maybeSingle(),sb.from("Experience").select("startDate").eq("userId",u.id),sb.from("Job").select("id,title,description,location,contractType,remoteMode,minExperienceYears,companyId,isActive").eq("isActive",true).limit(1000),
   sb.from("AuditLog").select("entityId,action")
     .eq("userId", u.id).eq("entityType", "Job")
     .in("action", Array.from(feedbackOrder.keys(), value => feedbackPrefix + value))
     .order("createdAt", { ascending: false }).order("id", { ascending: false }).limit(1000)
 ]);
 for (const result of [p,e,j,history]) if(result.error) throw result.error;
 const preferences = new Map<string, string>();
 for (const row of history.data ?? []) {
   if (row.entityId && !preferences.has(row.entityId)) {
     preferences.set(row.entityId, row.action.slice(feedbackPrefix.length));
   }
 }
 type ProfileRow={targetRoles?:unknown[]|null;targetCities?:unknown[]|null;contractPreferences?:unknown[]|null;remotePreference?:unknown|null;preferredSectors?:unknown[]|null};
 const profile:ProfileRow=(p.data??{}) as ProfileRow;const ex=e.data||[];const years=ex.length?Math.floor((Date.now()-Math.min(...ex.map((x:any)=>new Date(x.startDate).getTime())))/(365.25*86400000)):0;const roles=(profile.targetRoles??[]).map(n);const cities=(profile.targetCities??[]).map(n);const contracts=(profile.contractPreferences??[]).map(n);const remote=n(profile.remotePreference)||"indifferent";
 const rows=(j.data||[]).map((x:any)=>{const role=roles.length&&roles.some((r:string)=>n(x.title).includes(r))?1:0;const city=cities.length&&cities.includes(n(x.location))?1:0;const contract=contracts.length&&contracts.includes(n(x.contractType))?1:0;let rm=0;if(remote==="indifferent"||remote===n(x.remoteMode))rm=1;else if(remote==="yes"&&n(x.remoteMode)==="partial")rm=.5;const exp=years>=(x.minExperienceYears||0)?1:0;const base=(role+city+contract+rm+exp)/5*100;const completeness=[x.title,x.location,x.contractType,x.description].filter(Boolean).length/4*100;const score=Math.round(base*.7+completeness*.15+(x.description?.length>200?15:5));return {...x,feedback:preferences.get(x.id) ?? null,opportunityScore:Math.min(100,score),matchPercent:Math.round(base),breakdown:{role,city,contract,remote:rm,experience:exp},why:[role?"Métier cible correspondant":null,city?"Ville souhaitée":null,contract?"Contrat souhaité":null,rm?"Télétravail compatible":null,exp?"Expérience suffisante":null].filter(Boolean)}}).sort((a:any,b:any) =>
   (feedbackOrder.get(a.feedback) ?? 1) - (feedbackOrder.get(b.feedback) ?? 1) ||
   b.opportunityScore - a.opportunityScore || String(a.id).localeCompare(String(b.id))
 );
 return NextResponse.json({count:rows.length,opportunities:rows.slice(0,50)}, {headers:privateHeaders});
 }catch{return NextResponse.json({message:"Opportunités indisponibles."},{status:500});}}

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthUser(req);
    if (!auth) return NextResponse.json({ message: "Session requise." }, { status: 401 });
    const sb = adminClient();
    const writeLimit = await enforceApiRateLimit(req, sb, {
      scope: "opportunities-feedback", identity: `user:${auth.id}`,
      accountWindows:[{limit:30,windowSeconds:60},{limit:300,windowSeconds:3600}],
      ipWindows:[{limit:180,windowSeconds:60},{limit:1200,windowSeconds:3600}], requireIp:true,
    });
    if (writeLimit) return writeLimit;
    const body = await req.json().catch(() => null);
    const jobId = typeof body?.jobId === "string" ? body.jobId.trim() : "";
    if (!jobId || jobId.length > 256 || !feedbackOrder.has(body?.feedback)) {
      return NextResponse.json({ message: "Avis invalide." }, { status: 400 });
    }
    const user = await ensureUser(sb, auth);
    const job = await sb.from("Job").select("id").eq("id", jobId).eq("isActive", true).maybeSingle();
    if (job.error) throw job.error;
    if (!job.data) return NextResponse.json({ message: "Offre indisponible." }, { status: 404 });
    const { error } = await sb.from("AuditLog").insert({
      userId: user.id, action: feedbackPrefix + body.feedback, entityType: "Job", entityId: jobId,
      metadata: { source: typeof body.source === "string" ? body.source.slice(0, 100) : "discovery" },
    });
    if (error) throw error;
    return NextResponse.json({ ok: true, jobId, feedback: body.feedback }, { headers: privateHeaders });
  } catch {
    return NextResponse.json({ message: "Enregistrement de l’avis impossible." }, { status: 500 });
  }
}
