/** Institutional links and country boundaries. No publication or syndication grant is inferred. */
export const FNE_LIST = "https://fnecm.org/offres";
export const MINA_COUNTRIES = ["CM","GA","TD","CD","CG","CI","SN","BJ","BF","BI","MG"] as const;
const CM_HOSTS = new Set(["cm.minajobs.net","cm2024.minajobs.net","cameroun.minajobs.net"]);

function official(raw:string, base?:string):URL|null{
  try{
    const url=new URL(raw,base);
    if(url.protocol!=="https:" || url.username || url.password || url.port || raw.length>2048)return null;
    return url;
  }catch{return null}
}
export function fneLink(raw:string,kind:"listing"|"detail"):string|null{
  const u=official(raw,FNE_LIST);
  if(!u || u.origin!=="https://fnecm.org")return null;
  if(kind==="detail")return /^\/offre\/NET-OE-\d{4}-\d{6}\/?$/i.test(u.pathname)
      ?u.origin+u.pathname.replace(/\/$/,""):null;
  if(!/^\/offres\/?$/.test(u.pathname))return null;
  const page=u.searchParams.get("page");
  if(page!==null&&!/^[1-9]\d{0,3}$/.test(page))return null;
  return !page||page==="1"?FNE_LIST:FNE_LIST+"?page="+page;
}
export function minaFeed(raw:string):string|null{
  const u=official(raw);
  if(!u || !CM_HOSTS.has(u.hostname) || u.hash || u.search || !/^\/rss\/?$/.test(u.pathname))return null;
  return u.href;
}
export function minaJob(raw:string,country:string):string|null{
  const u=official(raw);
  if(!u || !MINA_COUNTRIES.some(c=>c===country))return null;
  if(country==="CM"?!CM_HOSTS.has(u.hostname):u.hostname!==country.toLowerCase()+".minajobs.net")return null;
  if(!/^\/(?:emplois\/[^/]+-\d+|emplois-stage-recrutement\/\d+(?:\/[^/]+)?)\/?$/.test(u.pathname))return null;
  return u.origin+u.pathname;
}
export function feedFormat(data:string):"rss"|"atom"|null {
  const xml=data.trim().replace(/^<\?xml[^>]*\?>\s*/i,"").replace(/<!--[\s\S]*?-->/g,"").trim();
  if(/<!DOCTYPE|<!ENTITY/i.test(xml))return null;
  if(/^<rss\b/i.test(xml)&&/<channel\b/i.test(xml)&&/<\/channel>\s*<\/rss>$/i.test(xml))return "rss";
  if(/^<feed\b/i.test(xml)&&/<\/feed>$/i.test(xml))return "atom";
  return null;
}
export function inspectAnchors(html:string){
  const fne=new Set<string>(),countries=new Set<string>(),feeds=new Set<string>();
  const page=html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi," ");
  for(const m of page.matchAll(/<(a|link)\b([^>]{0,4096})>/gi)){
    const href=m[2].match(/(?:^|\s)href\s*=\s*["']([^"']+)["']/i)?.[1];
    if(!href)continue;
    const url=fneLink(href,"detail");
    if(url)fne.add(url);
    const link=official(href);
    if(!link)continue;
    const cc=MINA_COUNTRIES.find(c=>link.hostname===c.toLowerCase()+".minajobs.net");
    if(cc)countries.add(cc);
    if(cc && /\btype\s*=\s*["']application\/(?:rss|atom)\+xml["']/i.test(m[2]))feeds.add(cc);
  }
  return {fneDetailLinks:fne.size,countries:[...countries].sort(),declaredFeedCountries:feeds.size};
}

const months="janvier fevrier mars avril mai juin juillet aout septembre octobre novembre decembre".split(" ");
function dateOf(text:string,start:RegExp,end=false){
  const part=text.match(start);
  if(!part)return null;
  const day=Number(part[1]),month=months.indexOf(part[2]),year=Number(part[3]);
  if(month<0 || year<2000 || year>2100)return null;
  const d=new Date(Date.UTC(year,month,day));
  if(d.getUTCDate()!==day)return null;
  // Cameroon observes UTC+1 throughout the year.
  return new Date(d.getTime()-3600000+(end?86399999:0)).toISOString();
}
export function fneFacts(plain:string){
  const lines=plain.split(/votre contact (?:à|a) l['’]agence|connectez-vous pour postuler/i)[0];
  const text=plain.split(/votre contact (?:à|a) l['’]agence/i)[0].normalize("NFD")
    .replace(/[\u0300-\u036f]/g,"").replace(/\s+/g," ").toLowerCase();
  const published=dateOf(text,/date de depot\s*:?\s*(\d{1,2}) ([a-z]+) (\d{4})/);
  const validity=dateOf(text,/date de validite\s*:?\s*(\d{1,2}) ([a-z]+) (\d{4})/,true);
  const application=dateOf(text,/date limite de candidature\s*:?\s*(\d{1,2}) ([a-z]+) (\d{4})/,true);
  const deadline=[validity,application].filter((s):s is string=>!!s).sort()[0]??null;
  const location=plain.match(/lieu de travail\s*:?\s*([^:]{1,110}?)\s+(?:salaire|exp[ée]rience|date de d[ée]p[ôo]t)\b/i)?.[1]??"";
  const description=lines.split(/missions\s*\/\s*t[âa]ches/i)[1]?.split(/vous devez [êe]tre connect[ée]|r[ée]sum[ée] de l['’]offre/i)[0]?.trim()??"";
  return {published,deadline,location,description};
}

export async function boundedText(r:Response,limit:number):Promise<string>{
  const reader=r.body?.getReader();
  if(!reader)throw Error("EMPTY_BODY");
  const decoder=new TextDecoder();
  let size=0,text="";
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done)return text+decoder.decode();
      size+=value.byteLength;
      if(size>limit)throw Error("RESPONSE_LIMIT");
      text+=decoder.decode(value,{stream:true});
    }
  }finally{await reader.cancel().catch(()=>{});}
}

const AGENT="JoblyDiscovery";
export function permitsAudit(text:string,path:string){
  // Conservative subset of REP. Decline ambiguous files, wildcard restrictions,
  // overlapping grants and unsupported rate directives rather than overriding them.
  if(text.includes("<") || text.includes("\u0000"))return false;
  let known=false,relevant=false,directives=false;
  for(const raw of text.split(/[\r\n]+/)){
    const line=raw.split("#")[0].trim();
    if(!line)continue;
    const index=line.indexOf(":");
    if(index<1)return false;
    const key=line.slice(0,index).trim().toLowerCase(),value=line.slice(index+1).trim();
    if(key==="user-agent"){
      if(directives)relevant=false;
      directives=false;
      known=true;
      if(!value)return false;
      relevant ||= value==="*" || AGENT.toLowerCase().includes(value.toLowerCase());
    }else{
      directives=true;
      if(!known && (key==="disallow" || key==="allow"))return false;
      if(!relevant)continue;
      if(["crawl-delay","request-rate","visit-time"].includes(key))return false;
      if(key==="disallow" && value && (value.includes("*") || value.includes("%") ||
        path.startsWith(value.replace(/\$$/,""))))return false;
    }
  }
  return known||!text.trim();
}
export const publicHeaders={"user-agent":AGENT+"/4.0"};
export async function robotsPolicy(origin:string,timeoutMs=8000){
  const r=await fetch(origin+"/robots.txt",{redirect:"manual",signal:AbortSignal.timeout(timeoutMs),headers:publicHeaders});
  if(r.status===404){await r.body?.cancel();return "";}
  if(r.status!==200){await r.body?.cancel();throw Error("POLICY_UNAVAILABLE");}
  return boundedText(r,512000);
}
