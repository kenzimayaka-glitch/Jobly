/** RemoWork's public, attributed feed. Never copied into Job, AI, matching or notifications. */
import {createHash} from "node:crypto";
type DB={from:(name:string)=>any};
export const regions:Record<string,string>={"AO":"angola","BF":"burkina-faso","BI":"burundi","BJ":"benin","BW":"botswana","CD":"democratic-republic-of-the-congo","CF":"central-african-republic","CG":"republic-of-the-congo","CI":"cote-divoire","CM":"cameroon","CV":"cabo-verde","DJ":"djibouti","DZ":"algeria","EG":"egypt","ER":"eritrea","ET":"ethiopia","GA":"gabon","GH":"ghana","GM":"gambia","GN":"guinea","GQ":"equatorial-guinea","GW":"guinea-bissau","KE":"kenya","KM":"comoros","LR":"liberia","LS":"lesotho","LY":"libya","MA":"morocco","MG":"madagascar","ML":"mali","MR":"mauritania","MU":"mauritius","MW":"malawi","MZ":"mozambique","NA":"namibia","NE":"niger","NG":"nigeria","RW":"rwanda","SC":"seychelles","SD":"sudan","SL":"sierra-leone","SN":"senegal","SO":"somalia","SS":"south-sudan","ST":"sao-tome-and-principe","SZ":"eswatini","TD":"chad","TG":"togo","TN":"tunisia","TZ":"tanzania","UG":"uganda","ZA":"south-africa","ZM":"zambia","ZW":"zimbabwe"};
const table="jobly_market_feeds";
const hour=3600000;
const iso=(n:number)=>new Date(n).toISOString();
const ua="JoblyFeedReview/1.0 (+https://jobly-c0651.vercel.app)";
const base="https://remowork.life";
const belongs=(code:string)=>Object.prototype.hasOwnProperty.call(regions,code);
export const categories=["engineering-and-development","data-and-analytics","product-and-project-management","customer-support-and-success","legal-and-compliance","writing-and-content","translation-and-localization","healthcare-and-clinical","education-and-training","consulting-and-strategy","design-and-creative","sales-and-business-development","marketing-and-growth","hr-and-people-operations","finance-and-accounting","operations-and-administration","science-and-research","media-and-entertainment","nonprofit-social-impact-and-other","travel-and-hospitality","sports-and-fitness","fashion-beauty-and-lifestyle"];
export function windowMarkets(part:number,now:number){
 if(!Number.isInteger(part)||part<0||part>3)throw Error("slot");
 const batch=categories.filter((_,i)=>i%4===part);
 const offset=Math.floor(now/(24*hour))%batch.length;
 return ["ALL",...batch.slice(offset),...batch.slice(0,offset)];
}
const pathFor=(key:string)=>"/feeds/jobs"+(key==="ALL"?"":"/"+key);
export function blocked(arg:string,key:string){
 if(!arg)return false;
 if(arg.length>200||arg.split("*").length>6)return true;
 const terminal=arg.endsWith("$");
 const rx=(terminal?arg.slice(0,-1):arg).split("*").map(part=>part.replace(/[.?^$+(){}|[\]\\]/g,"\\$&")).join(".*");
 return new RegExp("^"+rx+(terminal?"$":"")).test(pathFor(key));
}
function text(s:string){
 return s.replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/,"$1")
  .replace(/&(?:#\d{1,7}|#x[a-f0-9]{1,6}|amp|lt|gt|quot|apos|nbsp);/gi,v=>{
    if(v[1]==="#"){
      const n=v[2]==="x"?parseInt(v.slice(3),16):parseInt(v.slice(2),10);
      return n>0 && n<=0x10ffff?String.fromCodePoint(n):" ";
    }
    return ({"&amp;":"&","&lt;":"<","&gt;":">","&quot;":'"',"&apos;":"'","&nbsp;":" "} as Record<string,string>)[v]||" ";
  }).replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();
}
const plain=(s:string)=>s.normalize("NFD").replace(/\p{Mark}/gu,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
export function routeKey(link:string){
 const m=/^https:\/\/remowork\.life\/jobs\/([a-zA-Z0-9_-]{1,128})(?:\/[a-zA-Z0-9_%-]{1,360})?\/?(?:\?[a-zA-Z0-9_=&%-]{1,200})?$/.exec(link);
 if(!m||/%(?![0-9a-f]{2})|%(?:2f|5c|0d|0a|2e|00|25)/i.test(link))return null;
 const id=m[1].match(/^([a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})(?:-|$)/i)?.[1]||
   m[1].match(/^([0-9]+)(?:-[a-z].*)?$/i)?.[1]||(/^(?=.*[0-9])[a-z0-9_]{5,96}$/i.test(m[1])?m[1]:null);
 return id?createHash("sha256").update("remowork/"+id).digest("hex"):null;
}
const excluded=/\b(internship|intern|stage|trainee|survey|participant|freelance|volunteer|contractor|contributor|rater|tester|annotator|training|study|task|bounty|gig|prize|reward|microtask|raffle|unpaid)\b/i;
const contact=/\bhttps?:|@|www\.|(?:\d[- ().+]*){9}|[\u0000-\u0008\u202a-\u202e\u2066-\u2069]/i;
export function parseFeed(xml:string,now:number){
 if(xml.length>1500000||/<!DOCTYPE|<!ENTITY/i.test(xml)||
 !/^\s*(?:<\?xml[^>]*>\s*)?<rss\b[^>]*>\s*<channel>/i.test(xml)||!/<\/channel>\s*<\/rss>\s*$/i.test(xml))throw Error("rss");
 const parts=xml.split(/<item>/i).slice(1);
 if(parts.length>100||parts.length!==(xml.match(/<\/item>/gi)||[]).length)throw Error("size");
 const cards=[];const seen=new Set<string>();const names=new Set<string>();
 for(const part of parts){
   const block=part.split(/<\/item>/i)[0];
   const tag=(key:string)=>text(new RegExp("<"+key+">([\\s\\S]*?)</"+key+">","i").exec(block)?.[1]?.trim()||"");
   const url=tag("link"),id=routeKey(url),title=tag("title"),description=tag("description");
   const date=Date.parse(tag("pubDate")),key=plain(title);
   if(!id||seen.has(id)||names.has(key)||!key||title.length>230||description.length<8||description.length>900||
     !Number.isFinite(date)||date>now||date<=now-720*hour||contact.test(title+" "+description)||excluded.test(title)||
     /paid research|ai & data training/i.test(tag("category")))continue;
   // Only use the publisher's Where field, never prose or a title. No
   // country inference from an African region, employer or timezone.
   const field=/<description>([\s\S]*?)<\/description>/i.exec(block)?.[1]||"";
   const html=text(field.replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/,"$1")
     .replace(/&lt;/g,"<").replace(/&gt;/g,">")
     .replace(/<(?:br\s*\/?|\/p|\/div)>/ig," | "));
   const where=/(?:^|[| ])Where:\s*([^|]+)/i.exec(html)?.[1]||"";
   if(!where||/\b(except|exclude|excluding|not|anywhere|worldwide|outside)\b/i.test(where))continue;
   const namesHere=where.split(/[,;·•]|\s+and\s+(?!principe)/i).map(plain);
   const eligible=Object.keys(regions).filter(k=>namesHere.includes(plain(regions[k])));
   if(!eligible.length)continue;
   seen.add(id);names.add(key);
   cards.push({key:id,title,description,sourceUrl:url,listedAt:iso(date),eligible});
 }
 return {cards,raw:parts.length};
}
export function display(rows:any,market:string,now:number){
 if(!belongs(market)||!Array.isArray(rows))return [];
 const ids=new Set<string>(),titles=new Set<string>();
 return rows.slice(0,500).filter((x:any)=>{
    const until=Date.parse(x?.expires_at),title=typeof x?.title==="string"?plain(x.title):"";
    if(!title||!x?.key||!Array.isArray(x.eligible)||!x.eligible.includes(market)||
       !Number.isFinite(until)||until<=now||until>now+24*hour||routeKey(x.sourceUrl)!==x.key||
       !(Date.parse(x.listedAt)<=now && Date.parse(x.listedAt)>now-720*hour)||
       typeof x.description!=="string"||contact.test(x.title+" "+x.description)||ids.has(x.key)||titles.has(title))return false;
    ids.add(x.key);titles.add(title);return true;
   }).slice(0,100).map((x:any)=>({title:x.title,description:x.description,sourceUrl:x.sourceUrl,
      sourcePlatform:"RemoWork",countryCode:market,validUntil:x.expires_at,
      sourceKey:x.key,applicationReady:false,remoteMode:"REMOTE"}));
}
export async function readMarkets(db:{rpc:(name:any,args:any)=>any},market:string,now:number){
 if(!belongs(market))return [];
 const {data,error}=await db.rpc("jobly_publisher_market",{code:market});
 return error?[]:display(data,market,now);
}
async function bounded(res:Response,max:number){
 const reader=res.body?.getReader();
 if(!reader)throw Error("empty");
 let size=0,s="";
 const decoder=new TextDecoder("utf-8",{fatal:true});
 try{for(;;){
  const part=await reader.read();if(part.done)break;
  if((size+=part.value.byteLength)>max)throw Error("size");
  s+=decoder.decode(part.value,{stream:true});
 }}finally{await reader.cancel().catch(()=>{});}
 return s+decoder.decode();
}
function cooldown(res:Response){
 const value=res.headers.get("retry-after")||"";
 const ms=/^\d{1,8}$/.test(value)?Number(value)*1000:Date.parse(value)-Date.now();
 return iso(Date.now()+Math.max(24*hour,Number.isFinite(ms)?ms:0));
}
export async function collectMarkets(db:DB,slot:number,transport:typeof fetch=fetch){
 const now=Date.now(),start=iso(now),markets=windowMarkets(slot,now);
 const lock=await db.from(table).update({checked_at:start,next_at:iso(now+hour)})
    .eq("market","LOCK").lte("next_at",start).select("market").maybeSingle();
 if(lock.error)throw Error("lock");
 if(!lock.data)return {status:"NOT_DUE"};
 const pause=async(until:string)=>{const r=await db.from(table).update({next_at:until}).eq("market","LOCK").eq("checked_at",start);if(r.error)throw Error("backoff")};
 const headers={"User-Agent":ua,Accept:"text/plain"};
 const robots=await transport(base+"/robots.txt",{redirect:"error",cache:"no-store",signal:AbortSignal.timeout(4000),headers});
 if(robots.status!==404){
   if(!robots.ok){await pause(cooldown(robots));return {status:"ROBOTS_HOLD"}}
   const rules=await bounded(robots,512000);
   let relevant=false,group=false;
   for(const line of rules.split(/\r?\n/)){
    const [key,arg='']=line.split("#")[0].split(":").map(v=>v.trim().toLowerCase());
    if(key==="user-agent"){
      relevant=(group&&relevant)||arg==="*"||ua.toLowerCase().startsWith(arg);group=true;
    }else if(key)group=false;
    if(relevant&&((key==="disallow"&&arg&&markets.some(m=>blocked(arg,m)))||key==="crawl-delay"||key==="request-rate"))return {status:"ROBOTS_HOLD"};
   }
   if(/<html/i.test(rules))return {status:"ROBOTS_HOLD"};
 }
 const report:Record<string,{state:string,count:number}>={};
 for(const code of markets){
   if(Date.now()-now>43000)break;
   const lease=await db.from(table).update({checked_at:start,next_at:iso(now+(code==="ALL"?4:20)*hour)})
    .eq("market",code).lte("next_at",start).select("market,etag,items,state,raw_count").maybeSingle();
   if(lease.error)throw Error("lease");
   if(!lease.data)continue;
   let state="HOLD",count=0,raw=0,etag=null,items:any[]=[],stop=false;
   try{
     const prior=lease.data;
     const r=await transport(base+pathFor(code),
     {headers:{"User-Agent":ua,Accept:"application/rss+xml, application/xml",
        ...(prior.etag&&prior.state==="OK"?{"If-None-Match":prior.etag}:{})},
        signal:AbortSignal.timeout(4500),redirect:"error",cache:"no-store"});
     if(r.status===429||r.status===503){
        stop=true;state="THROTTLED";await pause(cooldown(r));
     }else if(r.status===304&&prior.etag&&prior.state==="OK"){
        state="OK";items=prior.items;etag=prior.etag;raw=prior.raw_count;
     }else if(r.status===404)state="UNSUPPORTED";
     else if(r.status===200&&/^(?:application\/(?:rss\+xml|xml)|text\/xml)(?:;|$)/i.test(r.headers.get("content-type")||"")){
        const parsed=parseFeed(await bounded(r,1500000),now);
        items=parsed.cards;raw=parsed.raw;state="OK";
        const tag=r.headers.get("etag");etag=tag&&tag.length<=200?tag:null;
     }else{state="HTTP_HOLD";stop=r.status===403||r.status===401}
   }catch{state="HOLD"}
   count=items.length;
   const saved=await db.from(table).update({state,items,raw_count:raw,etag,
    expires_at:state==="OK"?iso(now+24*hour):null}).eq("market",code).eq("checked_at",start).select("market").maybeSingle();
   if(saved.error||!saved.data)throw Error("cache");
   report[code]={state,count};
   if(stop)break;
   await new Promise(done=>setTimeout(done,350));
 }
 return {status:"OBSERVED",report};
}
