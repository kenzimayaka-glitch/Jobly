import {windowMarkets,regions,parseFeed,display,routeKey,blocked,collectMarkets} from "../lib/joblyPublisherFeed.ts";
import test from "node:test";
import assert from "node:assert/strict";
const now=Date.now();
const pub=new Date(now-3600000).toUTCString();
const href="https://remowork.life/jobs/AB23453/role";
const item=(url=href,market="Cameroon",date=pub,role="Editor at Example")=>"<item><title>"+role+"</title><description><![CDATA[<p>Remote position</p><p><b>Where:</b> "+market+"<br/>]]></description><link>"+url+"</link><pubDate>"+date+"</pubDate></item>";
const xml=s=>"<rss version=\"2.0\"><channel>"+s+"</channel></rss>";
test("country quota and fair rotation",()=>{
 let all=[0,1,2,3].flatMap(i=>windowMarkets(i,now));
 assert.equal(all.length,26);assert.equal(new Set(all).size,23);
 assert.equal(all.filter(k=>k==="ALL").length,4);
 assert.notDeepEqual(windowMarkets(0,now),windowMarkets(0,now+86400000));
 assert.throws(()=>windowMarkets(4,now));
});
test("only explicit markets, limited non-personal excerpts, stable URLs, no promotion",()=>{
 const {cards}=parseFeed(xml(item()+item(href+"2")+item(href.replace("role","new"))),now);
 assert.equal(cards.length,1);assert.equal(cards[0].sourceUrl,href);
 assert(!routeKey(href.replace(".life",".life.evil.test")));assert(!routeKey(href+"/.."));
 const ng=parseFeed(xml(item(href,"Nigeria")),now).cards;
 assert.deepEqual(ng.map(x=>x.eligible),[["NG"]]);
 const ngCache=ng.map(x=>({...x,expires_at:new Date(now+3600000).toISOString()}));
 assert.equal(display(ngCache,"CM",now).length,0);
 assert.equal(display(ngCache,"NG",now).length,1);
 for(const bad of [item(href,"World"),item(href,"Cameroon",pub,"Intern at Example"),
    item(href,"Cameroon",pub,"Contact x@example.test"),item(href,"Cameroon",new Date(now+86400000).toISOString()),
    item(href,"Cameroon",new Date(now-31*86400000).toISOString())])
  assert.equal(parseFeed(xml(bad),now).cards.length,0);
 assert.throws(()=>parseFeed("<!DOCTYPE rss>"+xml(item()),now));
 assert.throws(()=>parseFeed(xml(item().repeat(101)),now));
 const row=[{...cards[0],expires_at:new Date(now+3600000).toISOString()}];
 const [first]=display(row,"CM",now);assert.equal(first.applicationReady,false);
 assert.equal(first.sourcePlatform,"RemoWork");assert(!first.deadline);
 assert.deepEqual(display(row,"NE",now),[]);assert.deepEqual(display(row,"CM",now+3600000),[]);
});
function db(){
 const rows=new Map(["LOCK","ALL"].map(m=>[m,{market:m,next_at:"1970-01-01"}]));
 return {rows,from(){const where=[];let patch;
 return {update(x){patch=x;return this},select(){return this},eq(k,v){where.push(r=>r[k]===v);return this},
 lte(k,v){where.push(r=>r[k]<=v);return this},then(resolve){resolve(this.maybeSingle())},
 maybeSingle(){const row=[...rows.values()].find(r=>where.every(fn=>fn(r)));if(row)Object.assign(row,patch);return {data:row&&{...row}}}}}};
}
test("lock plus quota and backoff",async()=>{
 const storage=db();let calls=0;
 const transport=async url=>{calls++;return url.endsWith("robots.txt")?new Response("User-agent: *\nAllow: /"):new Response("",{status:429,headers:{"Retry-After":"200000"}})};
 const r=await collectMarkets(storage,0,transport);
 assert.equal(r.report.ALL.state,"THROTTLED");
 assert(Date.parse(storage.rows.get("LOCK").next_at)>=now+200000000);
 assert.equal((await collectMarkets(storage,1,transport)).status,"NOT_DUE");
 assert.equal(calls,2);
});
test("no transport past robots refusal",async()=>{
 const storage=db();const x=await collectMarkets(storage,0,async()=>new Response("User-agent: *\nDisallow: /feeds"));
 assert.equal(x.status,"ROBOTS_HOLD");
});
test("cache only, removal and projection",async()=>{
 const storage=db();const r=await collectMarkets(storage,0,async url=>url.endsWith("robots.txt")?new Response("User-agent: *\nAllow: /"):new Response(xml(item()),{headers:{"content-type":"application/rss+xml"}}));
 assert.equal(r.report.ALL.count,1);assert.equal(storage.rows.get("ALL").raw_count,1);
});
test("path rules and named markets only",()=>{
 assert(!blocked("/*?","ALL"));assert(blocked("/feeds/*","ALL"));assert(blocked("/*jobs$","ALL"));
 for(const [code,slug] of Object.entries(regions)){
  const result=parseFeed(xml(item(href,slug.replaceAll("-"," "))),now);
  assert.deepEqual(result.cards[0]?.eligible,[code],code);
 }
 assert.equal(parseFeed(xml(item(href,"Worldwide except Cameroon")),now).cards.length,0);
 assert.equal(parseFeed(xml(item(href,"Africa",pub,"Cameroon Manager at Example")),now).cards.length,0);
});
