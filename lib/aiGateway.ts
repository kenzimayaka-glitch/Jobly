import { JIA_NAME } from "./ai/brand";
import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { adminClient, ensureUser, getAuthUser } from "./server-auth";
import { AI_CREDITS_BY_PLAN, AI_OPERATION_COST, type AiOperation, type AiPlan } from "./aiEconomics";
import { getActivePlanCode } from "./entitlements";
import { buildJiaContext } from "./jiaContext";
import { maybeCreateJiaUpgradeNudge } from "./jia/subscriptionNudge";

export type GatewayResult = { ok:true; operation:AiOperation; credits:number; remaining:number; provider:string; aiName:typeof JIA_NAME; output:unknown } | { ok:false; status:number; message:string; upgradeSuggestion?: Awaited<ReturnType<typeof maybeCreateJiaUpgradeNudge>> };
const OPS = new Set<AiOperation>(["OFFER_INTELLIGENCE","CV_INTELLIGENCE","MATCHING","APPLICATION_COPILOT","APPLICATION_STRATEGY","LEARNING","INTERVIEW","CAREER_COMPANION","NOTIFICATION"]);
const normalize=(v:string)=>{const x=v.toUpperCase() as AiOperation; return OPS.has(x)?x:null};
const sha=(v:unknown)=>crypto.createHash("sha256").update(JSON.stringify(v)).digest("hex");
const redactPII=(v:string)=>v.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,"[email]").replace(/(?:\+?\d[\d\s().-]{7,}\d)/g,"[phone]");
const maxFor=(op:AiOperation,key:string)=>op==="CV_INTELLIGENCE"&&key==="cvText"?16000:4000;
const INPUT_KEYS:Record<AiOperation,string[]>={
  OFFER_INTELLIGENCE:["jobTitle","jobDescription","company","location","contract","skills"], CV_INTELLIGENCE:["cvText","targetRole","jobDescription"], MATCHING:["jobTitle","jobDescription","jobId","matchSignals"],
  APPLICATION_COPILOT:["jobTitle","jobDescription"], APPLICATION_STRATEGY:["jobTitle","jobDescription","applicationId","stage"], LEARNING:["goal","timePerWeek","targetRole","skillGaps"],
  INTERVIEW:["answer","difficulty","role","jobDescription","company"], CAREER_COMPANION:["goal","blocker","targetRole","horizon"], NOTIFICATION:["signalType","opportunityId","reason","urgency"], PAYMENT_SMS_INTELLIGENCE:[]
};
const sanitizeInput=(op:AiOperation,input:any)=>{if(!input||typeof input!=="object")return {};return Object.fromEntries((INPUT_KEYS[op]||[]).filter(k=>typeof input[k]==="string"||typeof input[k]==="number"||Array.isArray(input[k])).map(k=>[k,Array.isArray(input[k])?input[k].slice(0,20).map((x:any)=>redactPII(String(x)).slice(0,1000)):typeof input[k]==="string"?redactPII(String(input[k])).slice(0,maxFor(op,k)):input[k]]));};

export async function runAiGateway(req:NextRequest, raw:string, input:any={}):Promise<GatewayResult>{
  const op=normalize(raw); if(!op)return {ok:false,status:400,message:"Opération IA inconnue."};
  const auth=await getAuthUser(req); if(!auth)return {ok:false,status:401,message:"Session requise."};
  const sb=adminClient(); const user=await ensureUser(sb,auth);
  const denied={ok:false,status:403,message:"Le consentement de confidentialité est requis pour J’IA."} as const;
  if(!user.privacyAcceptedAt)return denied;
  const supabaseUrl=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const authorization=req.headers.get("authorization");
  if(!supabaseUrl || !supabaseKey || !authorization) return {ok:false,status:500,message:"Runtime Supabase IA non configuré."};
  const product=user.role==="RECRUITER"?"RECRUITER":"TALENT";
  const plan:AiPlan=await getActivePlanCode(sb,user.id,product);
  const cost=AI_OPERATION_COST[op],quota=AI_CREDITS_BY_PLAN[plan];
  const safeInput=sanitizeInput(op,input);
  // ai-core v11 verifies the same memory snapshot sent in the request.
  // Keep the snapshot stable across retries without dropping observed changes.
  const built=await buildJiaContext(sb,user.id,{operation:op,input:safeInput,memoryConfidence:"observed"});
  if(built.error||!built.context)return {ok:false,status:500,message:"Contexte J’IA indisponible."};
  const context=built.context;
  // The context also reads consent. Stop if it changed while loading.
  if(context.behavior.consented!==true)return denied;
  const started=Date.now(),requestHash=sha({op,input:safeInput,context:{profile:context.profile,skills:context.skills,experiences:context.experiences,memory:context.memory,behavior:context.behavior}});
  const before=await sb.from("AiUsage").select("id").eq("userId",user.id).eq("requestHash",requestHash).maybeSingle();
  if(before.error) return {ok:false,status:503,message:"Vérification du crédit J’IA indisponible."};
  const reserve=()=>sb.rpc("reserve_ai_credit",{p_user_id:user.id,p_plan_code:plan,p_operation:op,p_cost:cost,p_request_hash:requestHash});
  const {data:reservation,error:reservationError}=await reserve();
  if(reservationError)return {ok:false,status:500,message:"Réservation du crédit J’IA indisponible."};
  let row=Array.isArray(reservation)?reservation[0]:reservation;
  if(!row?.allowed){
    const upgradeSuggestion = await maybeCreateJiaUpgradeNudge(sb,user.id,plan,"AI_CREDITS",`La tâche demandée nécessite encore des crédits IA, mais le quota de ta formule est atteint.`,`Continuer les analyses J’IA au-delà du quota inclus`,plan === "FREE" ? "START" : plan === "START" ? "PREMIUM" : "PRO");
    const quotaMessage = plan === "FREE" ? `Le bonus J’IA de bienvenue est épuisé (${Number(row?.used_credits||0)}/${quota} crédits).` : `Quota IA mensuel atteint (${Number(row?.used_credits||0)}/${quota} crédits).`;
    return {ok:false,status:429,message:quotaMessage,upgradeSuggestion};
  }
  if(!row.usage_id) return {ok:false,status:503,message:"Réservation J’IA non confirmée."};
  let usageId=String(row.usage_id);
  // The SQL quota counts every row, including RESERVED. On a failed response
  // release just the provisional row. A concurrent success must never be undone.
  async function unavailable():Promise<GatewayResult>{
    if(before.data?.id===usageId) return {ok:false,status:502,message:"Runtime IA indisponible."};
    const {error}=await sb.from("AiUsage").delete()
      .eq("id",usageId).eq("userId",user.id).eq("requestHash",requestHash)
      .eq("provider","RESERVED").eq("model","reservation-v1");
    if(error) return {ok:false,status:503,message:"Vérification du crédit J’IA indisponible."};
    return {ok:false,status:502,message:"Runtime IA indisponible."};
  }
  let orchestration:any;
  try {
    // A withdrawal during context building or reservation must not forward
    // personal data. Only release the provisional usage owned by this call.
    const latest=await sb.from("User").select("privacyAcceptedAt")
      .eq("id",user.id).eq("authUserId",auth.id).maybeSingle();
    if(latest.error || latest.data?.privacyAcceptedAt!==user.privacyAcceptedAt){
      const released=await unavailable();
      if(!released.ok && released.status===503)return released;
      return latest.error?{ok:false,status:503,message:"Consentement J’IA indisponible."}:denied;
    }
    const response=await fetch(`${supabaseUrl.replace(/\/$/,"")}/functions/v1/ai-core`,{
      method:"POST",headers:{Authorization:authorization,apikey:supabaseKey,"Content-Type":"application/json","X-Jobly-AI-Usage":usageId},
      body:JSON.stringify({operation:op,input:safeInput,context,priority:"BALANCED"}),
      cache:"no-store",redirect:"error",signal:AbortSignal.timeout(35000)
    });
    if(!response.ok) return unavailable();
    orchestration=await response.json();
  } catch {
    return unavailable();
  }
  if(orchestration?.ok!==true || typeof orchestration.provider!=="string" ||
     !orchestration.provider.trim() || orchestration.provider==="RESERVED" ||
     (orchestration.userId && orchestration.userId!==auth.id) ||
     !orchestration.output || typeof orchestration.output!=="object" ||
     !Object.keys(orchestration.output).length) return unavailable();

  // Free-First: a local rules-based answer is useful but is not a generated
  // answer. Never overwrite a previous charge or another request's reservation.
  const localOnly=orchestration.provider==="DETERMINISTIC";
  const charged=localOnly?0:cost;
  let remaining=Number(row.remaining_credits);
  if(localOnly){
    if(before.data?.id!==usageId){
      const released=await sb.from("AiUsage").delete()
        .eq("id",usageId).eq("userId",user.id).eq("requestHash",requestHash)
        .eq("provider","RESERVED").eq("model","reservation-v1").select("id").maybeSingle();
      if(released.error) return {ok:false,status:503,message:"Vérification du crédit J’IA indisponible."};
      if(released.data?.id===usageId) remaining+=cost;
    }
  }else{
    const finish=()=>sb.from("AiUsage").update({
      provider:orchestration.provider,model:orchestration.model,latencyMs:Date.now()-started,success:true
    }).eq("id",usageId).eq("userId",user.id).eq("requestHash",requestHash).select("id").maybeSingle();
    let settled=await finish();
    if(!settled.error && !settled.data){
      // An overlapping failed attempt released our shared reservation. Recheck
      // the quota once, using the same idempotency key, without calling AI twice.
      const retry=await reserve();
      if(retry.error) return {ok:false,status:503,message:"Vérification du crédit J’IA indisponible."};
      row=Array.isArray(retry.data)?retry.data[0]:retry.data;
      if(!row?.allowed || !row.usage_id) return {ok:false,status:429,message:"Crédits J’IA indisponibles."};
      usageId=String(row.usage_id);
      settled=await finish();
    }
    if(settled.error || settled.data?.id!==usageId) return {ok:false,status:503,message:"Crédit J’IA non confirmé."};
    remaining=Number(row.remaining_credits);
  }
  const output:any=orchestration.output&&typeof orchestration.output==="object"?orchestration.output:{};
  const confidence=output.confidence==="HIGH"||output.confidence==="MEDIUM"||output.confidence==="LOW"?output.confidence:"MEDIUM";
  const traceBase={userId:user.id,actorRole:String(user.role),entityType:"AI_OPERATION",entityId:usageId,confidence,evidence:[{operation:op,provider:orchestration.provider,model:orchestration.model,requestHash,memorySignals:context.memory.length,eventSignals:context.behavior.eventCount}],metadata:{operation:op,credits:charged,attempts:orchestration.attempts,fallbackUsed:orchestration.fallbackUsed,latencyMs:Date.now()-started}};
  const observation=await sb.from("JiaIntelligenceTrace").insert({...traceBase,stage:"OBSERVATION",title:`J’IA — ${op}`,content:`Exécution de l’opération ${op}.`,sourceType:"AI_GATEWAY",sourceRef:"lib/aiGateway.ts",status:"RECORDED"}).select("id").single();
  if(!observation.error&&observation.data?.id){
    const actions=Array.isArray(output.suggestedActions)?output.suggestedActions:[];
    await sb.from("JiaIntelligenceTrace").insert({...traceBase,parentId:observation.data.id,stage:"RECOMMENDATION",title:`Résultat J’IA — ${op}`,content:JSON.stringify(orchestration.output).slice(0,12000),sourceType:"AI_GATEWAY",sourceRef:"lib/aiGateway.ts",status:actions.length?"PENDING_APPROVAL":"RECORDED",metadata:{...traceBase.metadata,suggestedActions:actions.slice(0,10),tracePolicy:"SUMMARY_ONLY"}});
  }
  await sb.from("AuditLog").insert({userId:user.id,action:"AI_OPERATION",entityType:"AiUsage",metadata:{operation:op,credits:charged,provider:orchestration.provider,model:orchestration.model,attempts:orchestration.attempts,fallbackUsed:orchestration.fallbackUsed,requestHash,memorySignals:context.memory.length,eventSignals:context.behavior.eventCount,consent:context.behavior.consented}});
  return {ok:true,operation:op,credits:charged,remaining,provider:orchestration.provider,aiName:JIA_NAME,output:orchestration.output};
}
