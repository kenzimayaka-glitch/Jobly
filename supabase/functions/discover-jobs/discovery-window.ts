import { discoveryParser as parser } from "./exhaustive-crawler.ts";
import { fetchStructuredSource, type DiscoveryItem } from "./sources.ts";
import { boundedText, fneLink, permitsAudit, publicHeaders, robotsPolicy } from "./cm-public.ts";
import type { SourceDefinition } from "./source-registry.ts";

type Source = SourceDefinition & {url:string};
type Cursor = {recent?:string[],after?:string,page?:string, offset?:number, depth?:number, trail?:string[]};
type Slot = {k:string, state:Cursor, token:string|null, cap:number};
type Result = {items:DiscoveryItem[],next:Cursor,partial:boolean,stats:{listingPages:number,detailPages:number,skipped:number}};
export const heldKeys = new Set(["unjobnet","devnetjobs","anpetogo","south_africa_gov_jobs"]);

export async function claimDiscovery(db:any,country:string,sources:Source[],limit:number,preview:boolean):Promise<Slot[]>{
  const keys=sources.filter(s=>s.enabled && !heldKeys.has(s.key) && !s.renderRequired && /^https:\/\//.test(s.url));
  // Native sources win ties. Last attempted time takes precedence to avoid starvation.
  if(country==="CM")keys.sort((a,b)=>Number(b.countries.length===1)-Number(a.countries.length===1));
  const eligible=keys.map(x=>x.key);
  if(!eligible.length)return [];
  const {data,error}=await db.rpc("jobly_discovery_take",{p_market:country,p_keys:eligible,p_limit:limit,p_preview:preview});
  if(error||!Array.isArray(data)||data.length>limit||new Set(data.map(r=>r.k)).size!==data.length)
    throw Error("WINDOW_UNAVAILABLE");
  for(const r of data)if(!eligible.includes(r.k)||!Number.isInteger(r.cap)||r.cap<1||r.cap>6||(!preview&&!r.token))
    throw Error("WINDOW_UNAVAILABLE");
  return data.sort((a:Slot,b:Slot)=>eligible.indexOf(a.k)-eligible.indexOf(b.k));
}

export async function finishDiscovery(db:any,market:string,slot:Slot,result?:Result){
  const status=!result?"RETRY":result.partial?"PARTIAL":Object.keys(result.next).length?"MORE":"DONE";
  const {data,error}=await db.rpc("jobly_discovery_finish",{p_market:market,p_key:slot.k,p_token:slot.token,
    p_next:result?.next??{},p_status:status});
  if(error||data!==true)throw Error("CHECKPOINT_REJECTED");
  return status;
}

function safeLink(raw:string,origin?:string){
  try{
    const u=new URL(raw);
    return raw.length<=1024 && u.protocol==="https:" && !u.username && !u.password && !u.port &&
      (!origin || u.origin===origin) ? parser.canonical(u.href) : null;
  }catch{return null}
}
function remaining(until:number,ms:number){
  const left=until-Date.now();
  if(left<=0)throw Error("SOURCE_TIMEOUT");
  return Math.min(ms,left);
}

export async function discoverSlice(source:Source,country:string,slot:Slot,until:number):Promise<Result>{
  const {page,after,recent=[],offset=0,depth=0,trail=[]}=slot.state;
  const cap=Math.min(slot.cap,country==="CM"?6:4);
  if(slot.k!==source.key || !source.countries.includes(country)||heldKeys.has(source.key)||!source.enabled||
     source.status!=="active"||source.renderRequired||!safeLink(source.url)||
     !Number.isInteger(offset)||offset<0||offset>4096||!Number.isInteger(depth)||depth<0||depth>15||
     !Array.isArray(recent)||recent.length>8||!Array.isArray(trail)||trail.length>15||cap<1)throw Error("SOURCE_SCOPE");
  const stats={listingPages:1,detailPages:0,skipped:0};
  const items:DiscoveryItem[]=[];
  remaining(until,1);
  if(source.captureMode==="api"||source.captureMode==="rss"){
    const pageInfo={more:false};
    const rows=await fetchStructuredSource(source.key,until,depth+1,cap,pageInfo);
    if(!rows||rows.length>4096)throw Error("SOURCE_FORMAT");
    const seen=new Set<string>();
    const batch=rows.filter(r=>{
      const url=safeLink(r.url);
      if(!url||seen.has(url))return false;
      r.url=url;seen.add(url);return true;
    });
    // A feed can shift while the invocation is suspended. If the last
    // acknowledged identity disappeared, replay a bounded prefix safely.
    const from=after?batch.findIndex(r=>r.url===after)+1:offset;
    let end=from,remainingCount=cap;
    for(;end<batch.length && remainingCount>0;end++){
      const r=batch[end];
      if(recent.includes(r.url))continue;
      remainingCount--;
      if(!r.title||!r.description||r.description.length>32000){stats.skipped++;continue}
      items.push(r);
    }
    const paged=source.key==="infosconcourseducation"||source.key==="jooble_cm";
    const tail=recent.concat(batch.slice(from,end).map(r=>r.url)).slice(-8);
    const next=end<batch.length?{depth,offset:end,after:batch[end-1].url,recent:tail}:
      paged && pageInfo.more && depth<15?{depth:depth+1,recent:tail}:{};
    return {items,next,stats,partial:false};
  }
  if(source.captureMode!=="http")throw Error("SOURCE_SCOPE");
  const original=new URL(source.url),origin=original.origin;
  const fne=source.key==="fne";
  const start=fne?fneLink(page||source.url,"listing"):safeLink(page||source.url,origin);
  if(!start || (fne&&country!=="CM") || trail.includes(start))throw Error("SOURCE_SCOPE");
  const robots=await robotsPolicy(origin,remaining(until,3500));
  const allowed=(url:string)=>{
    const u=new URL(url);
    return u.origin===origin && permitsAudit(robots,u.pathname+u.search);
  };
  const read=async(url:string,detail:boolean)=>{
    if(!allowed(url))throw Error("POLICY_HOLD");
    const response=await fetch(url,{headers:{...publicHeaders,accept:"text/html"},redirect:"error",
      signal:AbortSignal.timeout(remaining(until,4500))});
    if(response.status!==200){
      await response.body?.cancel();
      if(detail && (response.status===404||response.status===410))return null;
      throw Error(response.status===429?"RATE_LIMIT":"SOURCE_HTTP");
    }
    return boundedText(response,detail?384000:640000);
  };
  const html=await read(start,false);
  if(!html)throw Error("EMPTY_LISTING");
  const listings=new Set<string>();
  const entries=new Map<string,DiscoveryItem|null>();
  if(!fne)for(const data of parser.jsonLdJobs(html)){
    const job=parser.extractJob(data,start,source.key);
    const link=safeLink(job.url,origin);
    if(link && link!==start && allowed(link))entries.set(link,{...job,url:link});
  }
  for(const link of parser.links(html,start,512)){
    const url=safeLink(link.url,origin);
    if(!url)continue;
    const detail=fne?fneLink(url,"detail"):parser.isDetail(link,start,source.key)?url:null;
    if(detail){
      if(!entries.has(detail)&&allowed(detail))entries.set(detail,null);
      continue;
    }
    const candidate=fne?fneLink(url,"listing"):parser.isPagination(link)?url:null;
    if(candidate && candidate!==start && !trail.includes(candidate)&&allowed(candidate))listings.add(candidate);
  }
  const keys=[...entries.keys()];
  const from=after?keys.indexOf(after)+1:Math.min(offset,keys.length);
  let index=from,partial=false,count=0;
  // No second enrichment fetch. One in-flight detail. Retry starts at the first
  // unfinished detail, never beyond it. 404 and 410 are terminal for this pass.
  for(;index<keys.length && count<cap;index++){
    const url=keys[index];
    if(recent.includes(url))continue;
    count++;
    try{
      remaining(until,1);
      let item=entries.get(url);
      if(!item){
        const detail=await read(url,true);
        stats.detailPages++;
        if(!detail){stats.skipped++;continue}
        item=parser.extractHtmlItem(detail,url,source.key);
      }
      const kind=(item as {opportunityType?:string}).opportunityType;
      if(!item.title || !item.description || item.description.length>32000 ||
        (kind&&!["EMPLOI","STAGE","CONSULTANCE","APPEL_A_CANDIDATURE"].includes(kind)) ||
        (fne&&(!item.published||!item.deadline||!item.location||item.description.length<120))){
        stats.skipped++;continue;
      }
      items.push({...item,url});
    }catch(e){
      if(count===1)throw e;
      partial=true;break;
    }
  }
  const nextPage=[...listings].sort((a,b)=>a.localeCompare(b,"en",{numeric:true}))[0];
  const tail=recent.concat(keys.slice(from,index)).slice(-8);
  const next=index<keys.length?{page:start,offset:index,after:keys[index-1],depth,trail,recent:tail}:
    nextPage&&depth<15?{page:nextPage,depth:depth+1,trail:[...trail,start],recent:tail}:{};
  return {items,next,stats,partial};
}
