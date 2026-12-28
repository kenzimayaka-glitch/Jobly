// Pure planning only. No network, activation, payment or publication.
export const goal=300;
const day=86_400_000, hour=3_600_000;
const valid=n=>Number.isSafeInteger(n)&&n>=0;
function ensure(ok){if(!ok)throw Error("Invalid harvest policy or counters")}
function active(s){
  return s.status==="active" && s.enabled===true && !s.shadowCrawlEligible &&
    !s.renderRequired && (s.captureMode==="http" || (s.captureMode==="rss" && s.key==="minajobs_rss" && s.structuredAdapter==="minajobs_rss")) && /^https:\/\//.test(s.url);
}
export function coverage(sources,countries,scheduled,monthly={}){
  const keys=new Set(scheduled);
  ensure(countries.length===54 && new Set(countries).size===54);
  ensure(new Set(sources.map(s=>s.key)).size===sources.length);
  return countries.map(country=>{
    const list=sources.filter(s=>s.countries.includes(country));
    const count=Object.hasOwn(monthly,country)?monthly[country]:null;
    ensure(count===null||valid(count));
    return {country,active:list.filter(s=>s.enabled&&s.status==="active").length,
      shadow:list.filter(s=>s.shadowCrawlEligible===true).length,
      scheduled:list.filter(s=>keys.has(s.key)).length,
      distinct:count,remaining:count===null?null:Math.max(0,goal-count)};
  });
}

// State is per source. The caller owns durable storage and a single-writer
// lease; the reservation must be persisted before dispatch, including failures.
export function planHarvest({sources,countries,policy,state,now,monthly={},limit=20}){
  ensure(valid(now)&&valid(limit)&&limit>0&&limit<=20);
  const dayId=Math.floor(now/day);
  const pending=[],alerts=[];
  const rows=coverage(sources,countries,Object.keys(policy),monthly);
  const needs=new Map(rows.map(r=>[r.country,r.remaining]));
  for(const [key,p] of Object.entries(policy)){
    const s=sources.find(item=>item.key===key);
    if(!s||!active(s)||p.approved!==true||!p.authorizationRef?.trim()||!valid(p.expiresAt)||p.expiresAt<=now){
      alerts.push({key,reason:"UNAUTHORIZED_OR_INACTIVE"});continue;
    }
    ensure(valid(p.maxRunsPerDay)&&p.maxRunsPerDay>0&&valid(p.intervalMs)&&p.intervalMs>0&&
      Array.isArray(p.countries)&&p.countries.length>0&&p.countries.every(c=>s.countries.includes(c)&&needs.has(c)));
    const prev=Object.hasOwn(state,key)?state[key]:{};
    const used=prev.dayId===dayId?prev.used:0;
    ensure(valid(used)&&valid(prev.failures??0)&&valid(prev.lastAttempt??0)&&valid(prev.nextAt??0));
    if(!prev.lastNonempty||now-prev.lastNonempty>=day)alerts.push({key,reason:"NO_RECENT_YIELD"});
    if(prev.inFlight){alerts.push({key,reason:"CHECK_LEASE"});continue}
    if(prev.failures>=3){alerts.push({key,reason:"REVIEW_RETRIES"});continue}
    if(used>=p.maxRunsPerDay||now<(prev.nextAt??0))continue;
    const pool=[...new Set(p.countries)].filter(c=>needs.get(c)!==0);
    if(pool.length===0)continue;
    const last=prev.byCountry??{};
    // Oldest dispatched first so multi-country sources cannot starve others.
    const country=pool.sort((a,b)=>(last[a]??0)-(last[b]??0)||
      (needs.get(b)??goal)-(needs.get(a)??goal)||a.localeCompare(b))[0];
    pending.push({key,country,lastAttempt:prev.lastAttempt??0,reservation:{...prev,dayId,
      used:used+1,lastAttempt:now,inFlight:true,nextAt:now+p.intervalMs,
      byCountry:{...last,[country]:now}}});
  }
  return {alerts,dispatch:pending.sort((a,b)=>a.lastAttempt-b.lastAttempt||a.key.localeCompare(b.key)).slice(0,limit)};
}

export function finishHarvest(reservation,{now,success,accepted,retryAfterMs=0}){
  ensure(reservation.inFlight&&valid(now)&&now>=reservation.lastAttempt&&
    typeof success==="boolean"&&valid(accepted)&&valid(retryAfterMs));
  const failures=success?0:(reservation.failures??0)+1;
  const cooldown=success?0:Math.min(day,hour*2**(failures-1));
  return {...reservation,inFlight:false,failures,
    lastNonempty:success&&accepted>0?now:(reservation.lastNonempty??0),
    nextAt:Math.max(reservation.nextAt,now+cooldown,now+retryAfterMs)};
}
