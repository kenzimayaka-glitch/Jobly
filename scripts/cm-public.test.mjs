import assert from "node:assert/strict";
import test from "node:test";
import { FNE_LIST, MINA_COUNTRIES, boundedText, feedFormat, fneFacts, fneLink, inspectAnchors, minaFeed, minaJob, permitsAudit } from "../supabase/functions/discover-jobs/cm-public.ts";
import { fetchStructuredSource } from "../supabase/functions/discover-jobs/sources.ts";
import { crawlExhaustiveSource } from "../supabase/functions/discover-jobs/exhaustive-crawler.ts";

const path="/offre/NET-OE-2098-000001";
const sample="Missions / Tâches "+"Classement de dossiers fictifs. ".repeat(6)+
  " Date limite de candidature : 2 janvier 2099. Vous devez être connecté pour postuler. Résumé de l’offre Lieu de travail Garoua Salaire — Date de dépôt 28 décembre 2098 Date de validité 05 janvier 2099 Votre contact à l'agence FNE CONTACT_INTERDIT";
test("FNE • dates locales, échéance la plus proche, confidentialité",()=>{
  const facts=fneFacts(sample);
  assert.equal(facts.published,"2098-12-27T23:00:00.000Z");
  assert.equal(facts.deadline,"2099-01-02T22:59:59.999Z");
  assert.equal(facts.location,"Garoua");
  assert.doesNotMatch(facts.description,/CONTACT_INTERDIT|connecté/);
  assert.equal(fneFacts("Date de dépôt 31 février 2098").published,null);
});
test("FNE • aucune traversée d’origine et dédoublonnage",()=>{
  assert.equal(fneLink(path,"detail"),"https://fnecm.org"+path);
  assert.equal(fneLink("https://fnecm.org.invalid"+path,"detail"),null);
  assert.equal(fneLink("/offres?page=0","listing"),null);
  assert.equal(fneLink("/offres?page=2","listing"),FNE_LIST+"?page=2");
  assert.equal(inspectAnchors(('<a href="'+path+'">Test</a>').repeat(2)).fneDetailLinks,1);
});
test("Mina • 11 pays distincts, un site n’est pas un flux",()=>{
  const directory=MINA_COUNTRIES.map(c=>'<a href="https://'+c.toLowerCase()+'.minajobs.net/">Test</a>').join("");
  assert.equal(inspectAnchors(directory).countries.length,11);
  assert.equal(inspectAnchors(directory).declaredFeedCountries,0);
  for(const code of MINA_COUNTRIES){
    const job="https://"+code.toLowerCase()+".minajobs.net/emplois/test-123";
    assert.equal(minaJob(job,code),job);
    assert.equal(minaJob(job,code==="CM"?"CI":"CM"),null);
  }
  assert.equal(minaFeed("https://www.minajobs.net/rss"),null);
  assert.equal(minaJob("https://cm.minajobs.net.invalid/emplois/test-123","CM"),null);
  assert.equal(minaFeed("https://cm.minajobs.net/rss?token=x"),null);
});
test("Flux • format borné et politique de lecture",async()=>{
  assert.equal(feedFormat("<html><rss></rss></html>"),null);
  assert.equal(feedFormat("<!DOCTYPE doc><feed></feed>"),null);
  assert.equal(feedFormat('<?xml version="1.0"?><feed></feed>'),"atom");
  assert.equal(permitsAudit("User-agent: *\nDisallow: /offre/","/offres"),true);
  assert.equal(permitsAudit("User-agent: *\nDisallow: /offre/",path),false);
  assert.equal(permitsAudit("User-agent: JoblyDiscovery\nDisallow: /","/rss"),false);
  assert.equal(permitsAudit("<html>challenge</html>","/rss"),false);
  await assert.rejects(boundedText(new Response("123"),2),/RESPONSE_LIMIT/);
});
test("Mina • adaptateur sans réseau, aucun repli HTML",async t=>{
  const previous=globalThis.Deno;
  globalThis.Deno={env:{get:()=>undefined}};
  t.after(()=>{globalThis.Deno=previous});
  let reply=()=>new Response("<html>Refus</html>");
  const job="https://cm.minajobs.net/emplois/test-123";
  t.mock.method(globalThis,"fetch",async(url,opt)=>{
    assert.equal(opt.redirect,"manual");
    if(url==="https://cm2024.minajobs.net/robots.txt")return new Response("",{status:404});
    assert.equal(url,"https://cm2024.minajobs.net/rss");
    return reply();
  });
  const read=()=>fetchStructuredSource("minajobs_rss");
  await assert.rejects(read(),/MINA_FEED_INVALID/);
  reply=()=>new Response("",{status:302});
  await assert.rejects(read(),/MINA_HTTP_302/);
  const item=url=>"<item><title>Test</title><link>"+url+"</link></item>";
  reply=()=>new Response("<rss><channel>"+item(job)+item(job)+item(job.replace("cm.","sn."))+"</channel></rss>");
  assert.deepEqual((await read()).map(i=>i.url),[job]);
});
test("FNE • adaptateur sans réseau, aucune fiche non autorisée",async t=>{
  const visited=[];
  t.mock.method(globalThis,"fetch",async(url,opt)=>{
    visited.push(url);
    assert.notEqual(opt.redirect,"follow");
    if(url.endsWith("/robots.txt"))return new Response("User-agent: *\nDisallow: /offre/NET-OE-2098-000002");
    if(url===FNE_LIST)return new Response('<a href="'+path+'">Test</a><a href="'+path.slice(0,-1)+'2">Exclu</a><a href="https://example.invalid'+path+'">Externe</a>');
    return new Response("<h1>Secrétaire</h1><p>"+sample+"</p>");
  });
  const source={key:"fne",name:"FNE",url:FNE_LIST};
  assert.equal((await crawlExhaustiveSource(source,"SN")).items.length,0);
  assert.equal((await crawlExhaustiveSource({...source,key:"minajobs_rss"},"CM")).items.length,0);
  const {items}=await crawlExhaustiveSource(source,"CM");
  assert.deepEqual(visited,["https://fnecm.org/robots.txt",FNE_LIST,"https://fnecm.org"+path]);
  assert.equal(items.length,1);
  assert.equal(items[0].applicationPhone,null);
  assert.doesNotMatch(JSON.stringify(items),/CONTACT_INTERDIT/);
});
