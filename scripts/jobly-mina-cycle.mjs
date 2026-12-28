// Private operator. One unit, never schedules itself, never follows links or publishes.
// The caller supplies the independently checked rights record and a private quarantine sink.
import {harvestCycle} from "./jobly-harvest-cycle.mjs";
import {AFRICA_COUNTRIES,SOURCE_REGISTRY} from "../supabase/functions/discover-jobs/source-registry.ts";
import {boundedText,minaFeed,permitsAudit,publicHeaders} from "../supabase/functions/discover-jobs/cm-public.ts";
import {parseMinaFeed} from "../supabase/functions/discover-jobs/sources.ts";
import {publicationDecision} from "../supabase/functions/discover-jobs/publication-decision.ts";
const key="minajobs_rss";
const source=SOURCE_REGISTRY.find(s=>s.key===key);
const countries=AFRICA_COUNTRIES.map(c=>c.code);

export async function minaCycle({dir,permission,policyRecord,receipts,stageForReview,clock=Date.now,transport=fetch}){
  const url=minaFeed(source.url);
  const origin=url&&new URL(url);
  const now=clock();
  if(!origin || url!==source.url || typeof stageForReview!=="function" ||
     permission?.countries?.length!==1 || permission.countries[0]!=="CM" ||
     !policyRecord || policyRecord.url!==origin.origin+"/robots.txt" ||
     !Number.isSafeInteger(policyRecord.checkedAt) || policyRecord.checkedAt>now ||
     now-policyRecord.checkedAt>=86400000 || permission.robotExpiry>policyRecord.checkedAt+86400000 ||
     policyRecord.authorizationRef!==permission.authorizationRef || policyRecord.status!==200 ||
     typeof policyRecord.text!=="string" || !permitsAudit(policyRecord.text,origin.pathname)){
    return {dispatched:false,alerts:[{key,reason:"REVIEW_MINA_POLICY"}]};
  }
  const declined=Object.create(null);
  const adapter={url,authorizationRef:permission.authorizationRef,
    async oneRequest({country,redirect,signal}){
      if(country!=="CM" || redirect!=="error")throw Error("MARKET");
      const r=await transport(url,{redirect,signal,credentials:"omit",referrerPolicy:"no-referrer",
        headers:{...publicHeaders,accept:"application/rss+xml, application/atom+xml, application/xml, text/xml"}});
      if(r.status!==200 || r.redirected || r.url!==url){
        const retry=r.headers.get("retry-after")?.trim();
        const delay=retry && (/^\d+$/.test(retry)?Number(retry)*1000:Date.parse(retry)-clock());
        await r.body?.cancel();
        return {status:r.status,redirected:true,retryAfterMs:delay};
      }
      const xml=await boundedText(r,4000000);
      return {status:200,redirected:false,items:parseMinaFeed(xml)};
    },
    async stage(response,ctx){
      const batch=[];
      for(const item of response.items){
        const verdict=publicationDecision(item,key,ctx.country,new Date(clock()).toISOString());
        if(verdict.reason){declined[verdict.reason]=(declined[verdict.reason]??0)+1;continue}
        // No contact or application flags inferred. Check existing jobs again at reconciliation.
        batch.push({...item,location:verdict.location,deadline:verdict.deadline,published:verdict.sourcePublishedAt});
      }
      if(!batch.length)return {accepted:0};
      if(clock()>=Math.min(permission.robotExpiry,permission.expiresAt))throw Error("EXPIRED");
      const receipt=await stageForReview(batch,{...ctx,authorizationRef:permission.authorizationRef});
      if(!Number.isSafeInteger(receipt?.accepted) || receipt.accepted<0 || receipt.accepted>batch.length)
        throw Error("INVALID_RECEIPT");
      return {accepted:receipt.accepted};
    }};
  const cycle=await harvestCycle({dir,sources:SOURCE_REGISTRY,countries,policy:{[key]:permission},
    receipts,adapters:new Map([[key,adapter]]),clock});
  return {...cycle,declined:{...declined}};
}
