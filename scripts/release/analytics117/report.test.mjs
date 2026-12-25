import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {createRequire} from "node:module";
import {resolve} from "node:path";
import ts from "typescript";

// Compile the repository sources untouched. Only the authentication and Supabase
// interfaces are replaced. Neither a network client nor a live credential is used.
const require=createRequire(import.meta.url);
const {NextRequest}=require("next/server");
process.env.JOBLY_PUBLIC_URL="https://jobly.invalid";
function compile(file,imports={}){
  const local=createRequire(resolve(file));
  const {outputText}=ts.transpileModule(readFileSync(file,"utf8"),{
    fileName:file, compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true}
  });
  const mod={exports:{}};
  const load=name=>Object.hasOwn(imports,name)?imports[name]:local(name);
  new Function("require","exports","module",outputText)(load,mod.exports,mod);
  return mod.exports;
}

function fixture(){
  const rows=[]
  let actor={id:"owner",role:"ADMIN",active:true}
  const db={from(table){
    let fields="",patch,insert,aggregate=false
    const predicates=[]
    const result=()=>{
      if(aggregate)return table==="Job"?{error:{message:"source absent"}}:{count:table==="User"?19:0}
      const source=table==="AdminIdentity"?[{ownerUserId:actor.id,authUserId:actor.id+"-auth",active:actor.active}]:table==="JoblyAnalyticsReport"?rows:[]
      if(insert)source.push(insert)
      const found=source.filter(row=>predicates.every(f=>f(row)))
      if(patch)found.forEach(row=>Object.assign(row,patch))
      return {data:found.map(row=>Object.fromEntries(Object.entries(row).filter(([k])=>fields==="*"||fields.split(",").includes(k))))}
    }
    return {
      select(keys,opts){fields=keys;aggregate=opts?.count==="exact";return this},
      eq(k,v){predicates.push(r=>r[k]===v);return this},gt(k,v){predicates.push(r=>r[k]>v);return this},
      neq(){return this},gte(){return this},lte(){return this},order(){return this},range(){return this},limit(){return this},
      insert(data){insert={...data,id:"report-"+(rows.length+1)};return this},
      update(data){patch=data;return this},
      single(){return {data:result().data[0]}},maybeSingle(){return {data:result().data[0]||null}},
      then(resolve){resolve(result())}
    }
  }}
  const auth={adminClient:()=>db,getAuthUser:async()=>actor?{id:actor.id+"-auth"}:null,ensureUser:async()=>actor}
  const env={"@/lib/server-auth":auth}
  env["@/lib/adminAnalytics360"]=compile("lib/adminAnalytics360.ts",env)
  const base="https://jobly.invalid"
  const route=(path)=>compile("app/api/"+path+"/route.ts",env)
  const report=route("admin/analytics/export")
  const share=route("admin/analytics/reports/share")
  const list=route("admin/analytics/reports")
  const read=route("shared/analytics/[token]")
  return {
    rows,as(a){actor=a},
    pdf:()=>report.GET(new NextRequest(base+"/api/admin/analytics/export?format=pdf&period=7d")),
    history:()=>list.GET(new NextRequest(base+"/api/admin/analytics/reports")),
    share:(reportId,expiresInDays)=>share.POST(new NextRequest(base+"/api/admin/analytics/reports/share",{method:"POST",body:JSON.stringify({reportId,expiresInDays})})),
    open:async url=>read.GET(new NextRequest(url),{params:Promise.resolve({token:new URL(url).pathname.split("/").pop()})})
  }
}

test("J005 no report on missing credentials, wrong role or inactive admin",async()=>{
  const f=fixture()
  for(const [user,code] of [[null,401],[{role:"TALENT"},403],[{id:"owner",role:"ADMIN",active:false},403]]){
    f.as(user)
    assert.equal((await f.pdf()).status,code)
    assert.equal((await f.share("report-1",7)).status,code)
  }
  assert.equal(f.rows.length,0)
})

test("J005 to J112 PDF, history, private sharing, rotation and expiration",async()=>{
  const f=fixture(),response=await f.pdf()
  if(!response.ok)assert.fail(await response.text())
  assert.equal(response.headers.get("Content-Type"),"application/pdf")
  const id=response.headers.get("X-Report-Id")
  const pdf=Buffer.from(await response.arrayBuffer())
  const text=execFileSync("pdftotext",["-","-"],{input:pdf,encoding:"utf8"}).replace(/\s+/g," ")
  assert.match(text,/Talents & utilisateurs\s*19/)
  assert.match(text,/Offres agrégées\s*indisponible/)
  assert.equal(f.rows.length,1)
  assert.equal(id,f.rows[0].id)
  assert.equal((await (await f.history()).json()).reports[0].id,id)
  assert.equal((await f.share(id,31)).status,400)
  const before=Date.now()
  const {url,expiresAt}=await (await f.share(id,1)).json()
  assert.equal(new URL(url).origin,"https://jobly.invalid")
  assert.ok(Date.parse(expiresAt)>=before+86400000 && Date.parse(expiresAt)<=Date.now()+86400000)
  assert.ok(!JSON.stringify(f.rows).includes(url.split("/").pop()))
  f.as({id:"other",role:"ADMIN",active:true})
  assert.deepEqual((await (await f.history()).json()).reports,[])
  assert.equal((await f.share(id,1)).status,404)
  f.as(null)
  const shared=await f.open(url)
  assert.equal(shared.status,200)
  assert.match(shared.headers.get("Cache-Control"),/no-store/)
  const data=await shared.json()
  assert.equal(data.payload.rows[0].total_actuel,19)
  assert.equal(data.payload.rows[1].total_actuel,"indisponible")
  assert.equal(data.shareTokenHash,undefined)
  assert.equal(data.createdByUserId,undefined)
  f.as({id:"owner",role:"ADMIN",active:true})
  const second=await (await f.share(id,7)).json()
  assert.notEqual(second.url,url)
  assert.equal((await f.open(url)).status,404)
  assert.equal((await f.open(second.url)).status,200)
  f.rows[0].shareExpiresAt=new Date(Date.now()-1000).toISOString()
  assert.equal((await f.open(second.url)).status,404)
})
