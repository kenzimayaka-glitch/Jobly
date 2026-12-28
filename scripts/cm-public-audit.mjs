// Node 22.18+; public GET only. No job detail requests, redirects, database or credentials.
import { FNE_LIST, MINA_COUNTRIES, boundedText, feedFormat, inspectAnchors, permitsAudit, publicHeaders, robotsPolicy } from "../supabase/functions/discover-jobs/cm-public.ts";

async function check(url,type){
  const u=new URL(url);
  let policy;
  try{policy=await robotsPolicy(u.origin)}catch{return {status:"policy_unavailable"}}
  if(!permitsAudit(policy,u.pathname))return {status:"policy_restricted"};
  try{
    const r=await fetch(url,{headers:publicHeaders,redirect:"manual",signal:AbortSignal.timeout(12000)});
    if(r.status!==200){
      await r.body?.cancel();
      return {status:"not_read",http:r.status,redirectToCmListing:r.headers.get("location")==="https://cm.minajobs.net/emplois"};
    }
    const body=await boundedText(r,4000000);
    if(type==="feed"){
      const format=feedFormat(body);
      return {status:format||"not_feed",entries:format?(body.match(/<(?:item|entry)\b/gi)||[]).length:null};
    }
    const {countries,fneDetailLinks,declaredFeedCountries}=inspectAnchors(body);
    if(type==="directory")return {status:countries.length===MINA_COUNTRIES.length?"directory_complete":"directory_unverified",countries,declaredFeedCountries};
    return {status:fneDetailLinks?"listing_observed":"listing_unverified",fneDetailLinks};
  }catch{return {status:"read_error"}}
}
const report={
  fne:await check(FNE_LIST,"listing"),
  minaDirectory:await check("https://minajobs.net/","directory"),
  minaRequested:await check("https://www.minajobs.net/rss","feed"),
  minaRegistry:await check("https://cm2024.minajobs.net/rss","feed"),
  publication:"not_authorized_by_this_probe"
};
console.log(JSON.stringify(report));
if(report.fne.status!=="listing_observed"||report.minaDirectory.status!=="directory_complete"||
   !["rss","atom"].includes(report.minaRegistry.status))process.exitCode=2;
