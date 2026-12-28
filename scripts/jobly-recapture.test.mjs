import {storeCapture,recaptureDecision} from "../supabase/functions/job-harvest-ingest/recapture.mjs";
const test=async()=>{
  let checks=0;
  function expect(ok,name){if(!ok)throw Error(name);checks++}
  const instant="2026-12-01T00:00:00.000Z",later="2026-12-02T00:00:00.000Z";
  const source={sourceKey:"test",externalId:"https://example.test/a",sourceUrl:"https://example.test/a",
    title:"Synthetic",description:"Synthetic test only",publishedAt:instant,discoveredAt:instant,
    applicationProfile:{countryCode:"CM",publicationDateEstimated:true},
    payload:{published:instant,discoveredAt:instant,skills:["A"]},status:"PENDING",updatedAt:instant};
  const next={...source,discoveredAt:later,publishedAt:later,updatedAt:later,
    payload:{...source.payload,discoveredAt:later,published:later}};
  let old={...source,attempts:0};
  // Reproduce the previous conflict update: input overwrites status, not attempts.
  for(let i=0;i<3;i++){
    old={...old,...next};
    old={...old,status:"PROCESSED",attempts:old.attempts+1,jobId:"synthetic",processedAt:instant,payload:{...old.payload,processing:{state:"PROCESSED"}}};
  }
  const conflict={...old,...next};
  expect(conflict.status==="PENDING"&&conflict.attempts===3&&conflict.jobId==="synthetic"&&!conflict.payload.processing,"prior false retry");
  let row=old,writes=0,race=false;
  const db={from(name){
    if(name!=="JobHarvestCapture")throw Error("unexpected table");
    const filters={};let patch;
    return {
      select(){return this},eq(key,value){filters[key]=value;return this},
      update(p){patch=p;return this},
      insert(p){if(row)return {error:{code:"23505"}};row=p;writes++;return{}},
      maybeSingle(){
        if(race&&patch)row={...row,status:"PROCESSING"};
        if(!row||!Object.entries(filters).every(([key,value])=>row[key]===value))return {data:null};
        if(patch){writes++;row={...row,...patch}}
        return {data:row};
      }
    }
  }};
  old.id="synthetic-id";
  // Historical damage needs separate review. Start the prospective check at the first receipt.
  old.discoveredAt=instant;old.publishedAt=instant;old.payload.discoveredAt=instant;old.payload.published=instant;
  for(let i=0;i<4;i++)expect(await storeCapture(db,next)==="same","duplicate");
  expect(!writes&&row.attempts===3&&row.payload.processing.state==="PROCESSED","preserve success");
  const changed={...next,title:"Actual revision"};
  for(const status of ["QUARANTINED","EXPIRED","FAILED","PROCESSING"]){
    row={...old,status,lastError:"original"};
    await storeCapture(db,next);await storeCapture(db,changed);
    expect(!writes&&row.lastError==="original"&&row.status===status,"hold "+status)
  }
  row=old;race=true;
  expect(await storeCapture(db,changed)==="busy"&&!writes,"lost claim");
  row=old;race=false;
  expect(await storeCapture(db,changed)==="change"&&writes===1,"revision");
  expect(row.attempts===0&&row.status==="PENDING"&&row.publishedAt===instant&&row.discoveredAt===instant&&row.jobId===old.jobId,"first date");
  expect(recaptureDecision(row,changed)==="same","replay after change");
  expect(recaptureDecision({...old,applicationProfile:{publicationDateEstimated:false}},next)==="review","no inferred replacement");
  row=null;
  expect(await storeCapture(db,next)==="new"&&writes===2,"insert");
  return checks
};
console.log("recapture checks",await test());
