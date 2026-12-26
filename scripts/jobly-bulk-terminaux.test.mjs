import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { runInNewContext } from "node:vm";
const source=readFileSync("app/api/payments/sms/devices/route.ts","utf8")
  .replace(/^import [^;]+;/gm,"").replace(/^export /gm,"");
const code=stripTypeScriptTypes(source);
const live="350ac890-abca-4885-b46a-c7e0ab50560a";
const gone="78903242-bbbb-40ea-b111-aaee73734852";
const other="77672352-bbbb-40ea-b111-aaee73734852";
const catalog=[[live,"ACTIVE"],[gone,"REVOKED"],[other,"REVOKED"]].map(([id,status])=>({id,status,tokenHash:"not-public",deviceToken:"not-public"}));
async function fetchList(q="",role="ADMIN",active=true) {
  let access=0;
  const client={from(table){
    if(table==="AdminIdentity")return {eq(){return this},select(){return this},maybeSingle:()=>({data:{active}})};
    assert.equal(table,"PaymentSmsDevice");
    access++;
    let data=catalog;
    return {
      select(cols){
        const fields=cols.split(",");
        data=data.map(row=>Object.fromEntries(Object.entries(row).filter(([k])=>fields.includes(k))));
        return this;
      },
      in(key,values){data=data.filter(d=>values.includes(d[key]));return this},
      eq(key,v){data=data.filter(d=>d[key]===v);return this},
      order(){return this},
      limit(n){return {data:data.slice(0,n)}}
    };
  }};
  const get=runInNewContext(code+"\nGET",{URL,NextResponse:Response,
    getAuthUser:()=>role?{id:"auth"}:null,adminClient:()=>client,ensureUser:()=>({id:"owner",role})});
  const res=await get({url:"https://jobly.invalid/api/payments/sms/devices"+q});
  const body=await res.json();
  if(!res.ok)assert.equal(access,0);
  else assert.equal(res.headers.get("cache-control"),"private, no-store");
  return {status:res.status,body};
}
test("La liste principale ne contient que les terminaux actifs, sans secrets",async()=>{
  assert.deepEqual(await fetchList(),{status:200,body:{devices:[{id:live,status:"ACTIVE"}]}});
});
test("Seuls les UUID locaux demandés incluent les révocations, sans secrets",async()=>{
  assert.deepEqual(await fetchList("?localIds="+gone.toUpperCase()),{status:200,body:{devices:[{id:gone,status:"REVOKED"}]}});
  assert.deepEqual((await fetchList("?localIds="+live+","+gone)).body.devices.map(d=>d.id),[live,gone]);
});
test("Rejeter les doublons, filtres vides, mal formés ou supérieurs à 10",async()=>{
  for(const q of ["",",","@","unknown",gone+",",gone+"&localIds="+live,live+","+live.toUpperCase(),
      Array.from({length:11},(_,i)=>live.slice(0,-2)+String(i).padStart(2,"0")).join(",")]){
    const res=await fetchList("?localIds="+q);
    assert.equal(res.status,400);assert.equal(res.body.error,"INVALID_DEVICE_IDS");
  }
});
test("Les deux listes exigent l'identité administrateur active",async()=>{
  for(const q of ["","?localIds="+gone]){
    assert.equal((await fetchList(q,null)).status,401);
    assert.equal((await fetchList(q,"TALENT")).status,403);
    assert.equal((await fetchList(q,"ADMIN",false)).status,403);
  }
});
