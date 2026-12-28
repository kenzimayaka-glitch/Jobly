// Operator-side only. The caller supplies authenticated, private publication receipts,
// never a list of unverified jobs. No request or mutation occurs in this module.
import {goal} from "./jobly-harvest-plan.mjs";
import {resolveEffectivePublicationDate} from "../supabase/functions/_shared/job-freshness.ts";
const timestamp=s=>{
  if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(Z|[+-]\d\d:\d\d)$/.test(s))return NaN;
  const date=s.slice(0,10),d=new Date(date+"T00:00:00Z");
  return Number.isFinite(+d)&&d.toISOString().startsWith(date)?Date.parse(s):NaN;
};
const token=s=>typeof s==="string"&&/^[a-f0-9]{64}$/.test(s);
const proof=r=>token(r.licenseProof)&&token(r.sourceProof)&&token(r.placeProof)&&token(r.publicationProof);
const monthOf=value=>new Date(value).toISOString().slice(0,7);
export function monthlyReceipts({countries,events,asOf,complete=false}){
  const now=timestamp(asOf);
  if(!Number.isFinite(now)||countries.length!==54||new Set(countries).size!==54||
    !countries.every(c=>/^[A-Z]{2}$/.test(c))||!Array.isArray(events))throw Error("Invalid month or coverage");
  const month=monthOf(now);
  const table=new Map(countries.map(country=>[country,{country,goal,distinct:0,open:0,closed:0,conflicts:0,duplicates:0}]));
  const parents=[],keys=new Map(),valid=[],reasons={};
  function reject(reason){reasons[reason]=(reasons[reason]||0)+1}
  function root(i){while(parents[i]!==i){parents[i]=parents[parents[i]];i=parents[i]}return i}
  for(const e of events){
    if(!table.has(e.country)||e.type!=="EMPLOI"||e.locationCountry!==e.country){reject("unresolved");continue}
    if(!proof(e)||e.dateKind!=="SOURCE"||e.readBack!==true||!token(e.vacancyKey)||!token(e.canonicalUrlKey)||!token(e.contentKey)){
      reject("unverified");continue
    }
    const pub=timestamp(e.sourcePublishedAt),first=timestamp(e.firstPublishedAt),deadline=e.deadline==null?null:timestamp(e.deadline);
    if(!(pub<=first&&first<=now)||(deadline!==null&&!Number.isFinite(deadline))){reject("date");continue}
    const input={sourcePublishedAt:e.sourcePublishedAt,firstHarvestAt:null,createdAt:null,deadline:e.deadline??null};
    if(!resolveEffectivePublicationDate({...input,now:e.firstPublishedAt}).visible){reject("closed_at_publication");continue}
    const i=valid.length;
    parents.push(i);
    valid.push({e,pub,first,open:e.currentlyVisible===true&&resolveEffectivePublicationDate({...input,now:asOf}).visible});
    for(const key of ["vacancyKey","canonicalUrlKey","contentKey"]){
      const hash=key+":"+e[key];
      if(keys.has(hash))parents[root(i)]=root(keys.get(hash));else keys.set(hash,i);
    }
  }
  const groups=new Map();
  valid.forEach((row,i)=>{const id=root(i);if(!groups.has(id))groups.set(id,[]);groups.get(id).push(row)});
  for(const rows of groups.values()){
    const codes=new Set(rows.map(r=>r.e.country));
    if(codes.size!==1){
      for(const c of codes)table.get(c).conflicts++;
      reject("cross_country");continue
    }
    const dest=table.get(rows[0].e.country);
    rows.sort((a,b)=>a.first-b.first||a.pub-b.pub);
    const first=rows[0];
    dest.duplicates+=rows.length-1;
    // A new URL, a change of source or a late refresh cannot reset the month.
    if(monthOf(first.first)!==month||rows.some(r=>monthOf(r.pub)!==month)){reject("other_month");continue}
    dest.distinct++;
    if(rows.some(r=>r.open))dest.open++;else dest.closed++;
  }
  const rows=[...table.values()].map(r=>({...r,progressPercent:Math.floor(100*r.distinct/goal),
    shortfall:Math.max(0,goal-r.distinct),confirmed:complete===true&&r.distinct>=goal&&r.conflicts===0}));
  return {month,goals:goal*54,rows,confirmed:rows.filter(x=>x.confirmed).length,
    deficit:rows.reduce((n,x)=>n+x.shortfall,0),reasons};
}
