// Read-only, public JSON API only. Clause 113 https://himalayas.app/terms.
// No job payload or job URL in logs. Never use a last-update as an original publication date.
import {createHash} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {boundedText} from '../supabase/functions/discover-jobs/cm-public.ts';
const market=process.argv[2];
if(!['CM','ZA','KE','NG'].includes(market))throw Error('MARKET');
const labels={CM:'Cameroon',ZA:'South Africa',KE:'Kenya',NG:'Nigeria'};
const base='https://himalayas.app/jobs/api';
async function read(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(20000),redirect:'error',credentials:'omit',
  headers:{Accept:'application/json','User-Agent':'Jobly/1.0 (+https://jobly-c0651.vercel.app)'}});
 console.log('PUBLIC_API',market,r.status,r.headers.get('content-type')?.split(';')[0]);
 if(r.status!==200 || !r.headers.get('content-type')?.includes('application/json'))throw Error('API_UNAVAILABLE');
 return JSON.parse(await boundedText(r,3500000));
}
function check(j) {
 if(!j||!j.title||!j.guid||!j.companyName||!j.excerpt||!j.applicationLink)return 'shape';
 if(!['Full Time','Part Time','Contractor','Temporary'].includes(j.employmentType))return 'type';
 if(!j.locationRestrictions?.some(l=>[market,labels[market]].includes(l)))return 'market';
 const now=Date.now()/1000;
 if(!Number.isSafeInteger(j.pubDate)||!Number.isSafeInteger(j.expiryDate)||j.expiryDate<now+3600||j.pubDate>now||now-j.pubDate>2592000)return 'date';
 if(!/^https:\/\/himalayas\.app\/companies\/[\w-]+\/jobs\/[\w-]+(?:\?utm_source=api)?$/.test(j.applicationLink))return 'link';
 return 'ok';
}
try {
 const page=await read(base+'/search?country='+market+'&exclude_worldwide=true&sort=recent');
 const rows=page.jobs; if(!Array.isArray(rows))throw Error('SHAPE');
 const counts={};for(const j of rows){const reason=check(j);counts[reason]=(counts[reason]||0)+1}
 console.log('DISTRIBUTION',JSON.stringify(counts), 'rows',rows.length);
 const first=rows.find(j=>check(j)==='ok');
 if(!first)throw Error('NO_CANDIDATE');
 await new Promise(resolve=>setTimeout(resolve,2500));
 const {job}=await read(base+new URL(first.applicationLink).pathname);
 if(check(job)!=='ok'||job.guid!==first.guid||job.applicationLink!==first.applicationLink)throw Error('READBACK');
 const digest=createHash('sha256').update(job.guid).digest('hex');
 const payload={digest,market,location:labels[market],id:digest.slice(0,24),source:'discovery',sourcePlatform:'Himalayas',
  title:job.title,companyName:job.companyName,contractType:job.employmentType,description:job.excerpt,sourceUrl:job.applicationLink,
  remoteMode:'REMOTE',deadline:new Date(job.expiryDate*1000).toISOString(),applicationReady:false};
 await writeFile(join(process.env.RUNNER_TEMP,'authorized.json'),JSON.stringify(payload),{flag:'wx',mode:0o600});
 console.log('READBACK_OK',market,digest,'EXPLICIT_REMOTE','publication=unknown','KPI=0');
}catch(e){
 console.log('HOLD',/^[A-Z_]+$/.test(e.message)?e.message:'FORMAT_OR_TRANSPORT');
 process.exitCode=1;
}
