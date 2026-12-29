import test from 'node:test';
import assert from 'node:assert/strict';
import {claimDiscovery,finishDiscovery,discoverSlice} from '../supabase/functions/discover-jobs/discovery-window.ts';
import {FNE_LIST} from '../supabase/functions/discover-jobs/cm-public.ts';
const src={key:"fne",name:"Fixture",captureMode:"http",countries:["CM"],url:FNE_LIST,enabled:true,status:"active"};
const claim=(state={},cap=6)=>({k:"fne",cap,state,token:crypto.randomUUID()});
const link=n=>"/offre/NET-OE-2098-"+String(n).padStart(6,"0");
const listing=(n=14)=>Array.from({length:n},(_,i)=>'<a href="'+link(i+1)+'">x</a>').join("")+
  '<a href="'+link(1)+'">duplicate</a><a href="https://example.invalid/">outside</a><a href="/offres?page=2">page</a>';
const post=()=>'<h1>Responsable logistique</h1> Missions / Tâches '+("Exemple interne "+crypto.randomUUID()).repeat(5)+
  ' Vous devez être connecté Résumé de l’offre Lieu de travail Douala Salaire — Date de dépôt 28 décembre 2098 Date de validité 05 janvier 2099';
const run=(s=claim(),until=Date.now()+4000)=>discoverSlice(src,"CM",s,until);
function fixture(t,html,respond=()=>new Response(post())){
  const calls=[];
  t.mock.method(globalThis,"fetch",async(url,init)=>{
    assert.equal(init.redirect==="follow",false);
    assert.ok(init.signal);
    calls.push(url);
    if(url.endsWith("robots.txt"))return new Response("User-agent: *\\nDisallow: /private".replace("\\n","\n"));
    if(url===FNE_LIST)return new Response(html);
    if(url===FNE_LIST+"?page=2")return new Response('<a href="'+link(31)+'">x</a><a href="/offres">back</a>');
    return respond(url);
  });
  return calls;
}
test("single listing, six distinct CM details, checkpoint through pagination and cycle",async t=>{
  const calls=fixture(t,listing());
  let state={},ids=new Set();
  for(const n of [6,6,2,1]){
    calls.length=0;
    const result=await run(claim(state));
    assert.equal(result.items.length,n);assert.equal(calls.length,n+2);
    assert(!calls.some(u=>u.includes("invalid")));
    for(const item of result.items)ids.add(item.url);
    state=result.next;
  }
  assert.equal(ids.size,15);assert.deepEqual(state,{});
});
test("429 stops the slice before the failed detail, no loop, retry after pause",async t=>{
  let hold=true;
  const calls=fixture(t,listing(),url=>hold&&url.endsWith(link(3))?new Response("",{status:429}):new Response(post()));
  const first=await run();
  assert(first.partial);assert.equal(first.next.offset,2);assert.equal(first.items.length,2);assert.equal(calls.length,5);
  hold=false;
  const more=await run(claim(first.next,2));
  assert(more.items[0].url.endsWith(link(3)));assert.equal(more.items.length,2);
});
test("no request on expired budget, unsafe cursor, disabled grant or market conflict",async t=>{
  const calls=fixture(t,"");
  await assert.rejects(run(claim(),0),/TIMEOUT/);
  await assert.rejects(run(claim({page:"https://invalid.example"})),/SCOPE/);
  await assert.rejects(discoverSlice({...src,enabled:false},"CM",claim(),Infinity),/SCOPE/);
  await assert.rejects(discoverSlice(src,"SN",claim(),Infinity),/SCOPE/);
  assert.equal(calls.length,0);
});
test("response bytes and links capped before fanout",async t=>{
  const calls=fixture(t,listing(600));
  await assert.rejects(run(),/LINK_LIMIT/);assert.equal(calls.length,2);
  t.mock.restoreAll();
  const large=fixture(t,"X".repeat(640001));
  await assert.rejects(run(),/RESPONSE_LIMIT/);assert.equal(large.length,2);
});
test("source holds and no cursor from callers, reject failed or stale persistence",async()=>{
  const token=crypto.randomUUID();
  const db={rpc(name,a){
    if(name.endsWith("finish"))return {data:false};
    assert.deepEqual(a.p_keys,["fne","global"]);
    return {data:[{k:"fne",cap:2,state:{offset:4},token}]};
  }};
  const [s]=await claimDiscovery(db,"CM",[{...src,key:"global",countries:["CI","CM"]},{...src,key:"unjobnet"},src],2,false);
  assert.equal(s.state.offset,4);
  await assert.rejects(finishDiscovery(db,"CM",s),/CHECKPOINT/);
  await assert.rejects(claimDiscovery({rpc:()=>({error:true})},"CM",[src],2,false),/WINDOW/);
});
test("Mina feed paged locally, canonical dedup, no HTML, no cross-market",async t=>{
  const previous=globalThis.Deno;
  globalThis.Deno={env:{get:()=>undefined}};t.after(()=>{globalThis.Deno=previous});
  let calls=0;
  const rss=n=>"<item><title>Fixture</title><link>https://cm.minajobs.net/emplois/test-"+n+"</link><description>Fictif</description></item>";
  t.mock.method(globalThis,"fetch",async url=>{
    calls++;
    if(url.endsWith("robots.txt"))return new Response("");
    return new Response("<rss><channel>"+[1,1,2,3].map(rss).join("")+rss(4).replace("cm.","sn.")+"</channel></rss>");
  });
  const key="minajobs_rss";
  const read=state=>discoverSlice({...src,key,captureMode:"rss",url:"https://cm2024.minajobs.net/rss"},"CM",{...claim(state,2),k:key},Date.now()+5000);
  let a=await read({}),b=await read(a.next);
  assert.equal(calls,4);assert.equal(a.items.length,2);assert.equal(b.items.length,1);
  assert(b.items[0].url.endsWith("-3"));assert.deepEqual(b.next,{});
});

test("removed listing before checkpoint cannot skip a surviving requisition",async t=>{
  fixture(t,listing());
  const first=await run(claim({},3));
  t.mock.restoreAll();
  fixture(t,listing().replace(link(1),link(3)));
  const second=await run(claim(first.next,3));
  assert(second.items[0].url.endsWith(link(4)));
});
test("original slot reconstructed from source defaults only",async()=>{
  const {buildSourceRunPlan}=await import("../supabase/functions/discover-jobs/source-engine.ts");
  const {resolveSourceUrl}=await import("../supabase/functions/discover-jobs/country-url-resolver.ts");
  const active=buildSourceRunPlan("CM").filter(s=>s.enabled && (resolveSourceUrl(s,"CM").url||s.url));
  const offset=(Math.floor(Date.parse("2026-12-29T00:15:00Z")/21600000)%Math.ceil(active.length/4))*4;
  const keys=active.slice(offset).concat(active.slice(0,offset)).slice(0,4).map(s=>s.key);
  console.log("JOBLY_DEFAULT_ONLY",active.length,offset,keys.join(","));
  assert.equal(keys.length,4);
});

test("provider timestamps are never promoted to publication evidence",async t=>{
  const previous=globalThis.Deno;
  t.after(()=>{globalThis.Deno=previous});
  const protect=crypto.randomUUID();
  globalThis.Deno={env:{get:(k)=>k.endsWith("_KEY")?protect:k.endsWith("_URL")?"https://feed.invalid/fixture":undefined}};
  const {fetchStructuredSource}=await import("../supabase/functions/discover-jobs/sources.ts");
  const fake={url:"https://fixture.invalid/post",link:"https://fixture.invalid/post",title:"Fixture",updated:"2099-01-01",dateCreated:"2099-01-02"};
  t.mock.method(globalThis,"fetch",async(url,opts)=>{
    assert.equal(new URL(url).hostname,"feed.invalid");
    assert.equal(opts.redirect,"error");
    return Response.json({jobs:[fake],results:[fake]});
  });
  for(const key of ["techmap_cm","jooble_cm"]){
    assert.equal((await fetchStructuredSource(key))[0].published,null);
  }
  fake.datePosted="2020-02-03";
  for(const key of ["techmap_cm","jooble_cm"]){
    assert.equal((await fetchStructuredSource(key))[0].published,"2020-02-03");
  }
});
test("a filtered provider page retains a continuation, never follows article links",async t=>{
  let calls=0;
  t.mock.method(globalThis,"fetch",async url=>{
    calls++;
    assert.equal(new URL(url).searchParams.get("page"),"1");
    return Response.json([{link:"https://notinfosconcourseducation.com/recrutement/",title:{rendered:"Emploi"},content:{rendered:"Fixture"}}],
      {headers:{"x-wp-totalpages":"2"}});
  });
  const key="infosconcourseducation";
  const result=await discoverSlice({...src,key,captureMode:"api",url:"https://infosconcourseducation.com/"}, "CM",{...claim({},1),k:key},Date.now()+4000);
  assert.equal(calls,1);assert.equal(result.items.length,0);assert.equal(result.next.depth,1);
});
test("generic CM listing is bounded before enrichment and keeps canonical URLs",async t=>{
  const key="emploi_cm",url="https://fixture.invalid/recherche-jobs-cameroun";
  let calls=0;
  t.mock.method(globalThis,"fetch",async (request,opts)=>{
    calls++;assert.notEqual(opts.redirect,"follow");
    if(request.endsWith("robots.txt"))return new Response("");
    if(request===url)return new Response(Array.from({length:60},(_,i)=>'<a href="/jobs/role-'+i+'?utm_source=f">Emploi</a>').join(""));
    assert(!request.includes("utm_source"));
    const doc={"@type":"JobPosting",title:"Offre emploi exercice",description:request.endsWith("role-2")?"Exercice sans envoi":"Préparation des expéditions au dépôt. Contrôle des stocks et rapprochement des commandes des magasins de la région de Douala. Suivi des délais de transport.",url:request};
    return new Response('<script type="application/ld+json">'+JSON.stringify(doc)+'</script>');
  });
  const result=await discoverSlice({...src,key,url},"CM",{...claim({},2),k:key},Date.now()+5000);
  assert.equal(calls,4);assert.equal(result.next.offset,2);assert.equal(result.items.length,2);
  const negative=await discoverSlice({...src,key,url},"CM",{...claim(result.next,1),k:key},Date.now()+5000);
  assert.equal(negative.items.length,0);assert.equal(negative.stats.skipped,1);assert.equal(negative.next.offset,3);
});
