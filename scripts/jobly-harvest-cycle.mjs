// Jobly operator provider boundary. All state and evidence stays off the public runner.
// The operator injects an audited adapter for ONE approved HTTP unit, not arbitrary URLs.
// No automatic enrollment, redirect, contact, posting or fallback on missing authorization.
import {reserveHarvest,settleHarvest} from "./jobly-harvest-ledger.mjs";
import {monthlyReceipts} from "./jobly-monthly-receipts.mjs";
export async function harvestCycle({dir,sources,countries,policy,receipts,adapters,clock=Date.now}){
  const now=clock();
  const report=monthlyReceipts({countries,events:receipts,asOf:new Date(now).toISOString()});
  const monthly=Object.fromEntries(report.rows.map(r=>[r.country,r.distinct]));
  const approved=Object.create(null),alerts=[];
  for(const [key,p] of Object.entries(policy)){
    const source=sources.find(s=>s.key===key);
    const adapter=adapters.get(key);
    if(!source || !adapter || adapter.url!==source.url || adapter.authorizationRef!==p.authorizationRef ||
      p.url!==source.url || p.noCost!==true || p.robotsChecked!==true || p.replicationAllowed!==true ||
      !Number.isSafeInteger(p.maxRequestsPerDay) || p.maxRequestsPerDay<1 || !Number.isSafeInteger(p.robotExpiry) ||
      p.robotExpiry<=now || !Number.isSafeInteger(p.minDelayMs)||p.minDelayMs<1 ||
      typeof adapter.oneRequest!=="function" || typeof adapter.stage!=="function"){
        alerts.push({key,reason:"REVIEW_ADAPTER_OR_PERMISSION"}); continue;
    }
    approved[key]={...p,maxRunsPerDay:Math.min(p.maxRequestsPerDay,p.maxRunsPerDay),
      expiresAt:Math.min(p.robotExpiry,p.expiresAt),intervalMs:Math.max(p.intervalMs,p.minDelayMs)};
  }
  const reserved=await reserveHarvest(dir,{sources,countries,policy:approved,monthly,now});
  alerts.push(...reserved.alerts);
  const lease=reserved.lease;
  if(!lease)return {alerts,dispatched:false};
  const {key,country}=lease,p=approved[key],adapter=adapters.get(key);
  let success=false,accepted=0,retryAfterMs=0,reason="ADAPTER_FAILED";
  try{
    const start=clock();
    if(start<now || start>=p.expiresAt || Math.floor(start/86400000)!==Math.floor(now/86400000)){
      reason="RESERVATION_WINDOW_CLOSED";
    }else{
      const response=await adapter.oneRequest({country,redirect:"error",signal:AbortSignal.timeout(15000)});
      if(response.status===429 || response.status===503){
        reason="THROTTLED";
        retryAfterMs=Number.isSafeInteger(response.retryAfterMs)&&response.retryAfterMs>0?response.retryAfterMs:86400000;
      }else if(response.status!==200 || response.redirected!==false || clock()>=p.expiresAt){
        reason="REVIEW_RESPONSE";
      }else{
        // stage must preserve first capture dates, never extend dates or publish directly.
        const result=await adapter.stage(response,{sourceKey:key,country});
        if(!Number.isSafeInteger(result?.accepted)||result.accepted<0)throw Error("Missing receipt");
        success=true;accepted=result.accepted;
      }
    }
  }catch{/* Do not expose network exceptions, private URLs or payloads. */}
  await settleHarvest(dir,lease,{now:clock(),success,accepted,retryAfterMs});
  if(!success)alerts.push({key,reason});
  return {alerts,dispatched:true,key,country,success,accepted};
}
