import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const root = "apps/android/app/src/main/java/com/jobly/android/";
const routes = read(root+"Desk.kt");
const master = read("docs/design/JOBLY-PROMPT-MAITRE-IMMERSIVE-360-20261210.md");
const register = JSON.parse(read("docs/design/native-route-register-20261210.json")).pages;
const overlay = read("docs/design/JOBLY-117-QA-20261224.md");
const rows = doc => doc.split("\n").filter(line => /^\| J-\d{3} \|/.test(line)).map(line => {
  const [,id,source,origin,entry,next] = line.split("|").map(part => part.trim());
  const [,route,,file] = source.split("\x60");
  return {id,route,file,origin,entry,next};
});
const catalog = rows(overlay);
const menu = new Map([...routes.matchAll(/^    (\w+)\("(\/[^"]+)"/gm)].map(m=>[m[1],m[2]]));

test("every master ID is bound to its registered source and a concrete follow-up",()=>{
  const expected = rows(master);
  assert.equal(expected.length,117);
  assert.equal(catalog.length,117);
  assert.equal(register.length,117);
  assert.equal(new Set(catalog.map(row=>row.id)).size,117);
  assert.equal(new Set(catalog.map(row=>row.route)).size,117);
  for(const {id,route,file} of expected){
    const page = register.find(p=>p.route===route);
    assert.equal(page?.source,file,route);
    const item = catalog.find(row=>row.id===id);
    assert.equal(item?.route,route,id);
    assert.equal(item.origin,({WEB:"Web",PARTIAL:"Partiel",COMPOSE:"Compose"})[page.android.split("_")[0]]);
    assert.ok(item.next.length>=20,id);
  }
});

test("each declared role has five distinct primary tabs and documented access",()=>{
  const covered=new Set();
  const groups=[...routes.matchAll(/"(\w+)" -> listOf\(([^)]*)\)/g)];
  assert.deepEqual(groups.map(m=>m[1]).sort(),["admin","partner","recruiter","talent"]);
  for(const [,role,raw] of groups){
    const codes=raw.split(",");
    assert.equal(new Set(codes.slice(0,5)).size,5);
    assert.equal(codes.length,new Set(codes).size);
    for(const code of codes){
      const route=menu.get(code);
      const item=catalog.find(row=>row.route===route);
      assert.ok(item?.entry.split(" · ").at(-1).split(", ").includes(role),role+" "+code);
      covered.add(route);
    }
  }
  assert.equal(covered.size,menu.size);
  assert.equal(covered.size,86);
  assert.equal(catalog.filter(x=>x.origin==="Web" && x.entry==="Hors nouvel espace").length,0);
  assert.equal(catalog.filter(x=>x.entry==="Hors nouvel espace").length,0);
});

test("direct workspace does not use the WebView bridge or local credential storage",()=>{
  for(const path of ["JoblyDeskActivity.kt","JoblySession.kt","Desk.kt","SharedDocument.kt","DirectTools.kt","DirectTalent.kt","Enrolment.kt"]){
    const source=read(root+path);
    assert.doesNotMatch(source,/android\.webkit|evaluateJavascript\(|getSharedPreferences\(|CookieManager|JavascriptInterface/);
  }
  assert.match(read(root+"JoblySession.kt"),/instanceFollowRedirects=false/);
});

test("24 reference fingerprints appear in the master and the evidence index",()=>{
  const index=read("docs/design/JOBLY-BULKS-20261224.md");
  const expected=[...master.matchAll(/^\| \d\d [^|]+, ([a-f0-9]{12}) \|/gm)].map(m=>m[1]);
  assert.equal(new Set(expected).size,24);
  for(const sha of expected)assert.ok(index.includes(sha),sha);
});

test("all 31 non-menu records have a concrete Kotlin entry point",()=>{
  const other=catalog.filter(row=>![...menu.values()].includes(row.route));
  assert.equal(other.length,31);
  const sources=["JoblyDeskActivity","SharedDocument","DirectTools","Enrolment","NativeRecoveryScreen","NativeActivationScreen","NativePublicPages","NativePublicPassScreen"].map(name=>read(root+name+".kt")).join("\n");
  for(const row of other){
    const name=row.entry.split(" · ")[0];
    assert.ok(sources.includes(name),row.id+" "+name);
  }
});
