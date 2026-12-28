import { ingestHarvestItems } from "./harvest-core.ts";
const check=(v:unknown,msg:string)=>{if(!v)throw Error(msg)};
Deno.test("quota, reprise, absence d’écriture sur capture terminale et dates hors règle",async()=>{
 let row:any=null,writes=0;
 const db={from(name:string){
  check(name==="JobHarvestCapture","table");
  const eq:Record<string,unknown>={};let patch:any=null;
  return {select(){return this},eq(k:string,v:unknown){eq[k]=v;return this},
    maybeSingle(){
      if(!row||!Object.keys(eq).every(k=>row[k]===eq[k]))return {data:null};
      if(patch){row={...row,...patch};writes++}
      return {data:row};
    },
    insert(r:any){writes++;row={...r,id:"probe",attempts:0};return {}},
    update(p:any){patch=p;return this}
  }
 }};
 const item={countryCode:"CM",sourceKey:"isolated",url:"https://example.test/a",location:"Douala",
  title:"Logistique",description:"Organisation des stocks",published:new Date(Date.now()-3600000).toISOString()};
 const run=async(rows:unknown[])=>(await ingestHarvestItems(db,rows)).json();
 check((await ingestHarvestItems(db,Array(501).fill(item))).status===413,"batch");
 const invalid=await run([{...item,published:"bad"},{...item,deadline:"invalid"},{...item,url:"https://test@example.test/path"},
  {...item,published:new Date(Date.now()+86400000).toISOString()},{...item,deadline:new Date(Date.now()-1000).toISOString()}]);
 check(invalid.skipped+invalid.expired===5&&writes===0,"reject");
 const initial=await run([item,item]);check(initial.insertedOrRefreshed===1&&initial.skipped===1&&writes===1,"insert");
 const original=row.discoveredAt;
 row.status="QUARANTINED";row.attempts=3;row.jobId="unchanged";row.lastError="MAX_PROCESS_ATTEMPTS";
 check((await run([item])).unchanged===1,"identical");
 check((await run([{...item,title:"Correction"}])).review===1,"review");
 check(row.status==="QUARANTINED"&&row.attempts===3&&row.lastError==="MAX_PROCESS_ATTEMPTS"&&row.jobId==="unchanged"&&writes===1,"terminal");
 row.status="PROCESSING";
 check((await run([item])).concurrent===1&&writes===1,"concurrent");
 row.status="PROCESSED";
 check((await run([{...item,title:"Correction"}])).insertedOrRefreshed===1,"changed");
 check(row.status==="PENDING"&&row.attempts===0&&row.discoveredAt===original&&writes===2,"budget");
});
