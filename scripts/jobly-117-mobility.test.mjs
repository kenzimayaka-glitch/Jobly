import test from "node:test";
import assert from "node:assert/strict";
import { assignmentFolder, evidenceBytes, evidenceFile, housingUpdate } from "../lib/mobilityDesk.ts";

const provider="008b7f54-2f39-463b-89d6-a6d664efad0c";
const assignment="aced37a5-1d4e-4a5f-86aa-22df1ae24e62";

test("J032 provider and assignment are independent path components",()=>{
  assert.equal(assignmentFolder(provider,assignment),"assignment-evidence/v1/"+provider+"/"+assignment);
  assert.notEqual(assignmentFolder(provider,assignment),assignmentFolder(assignment,provider));
  for(const id of ["../","",provider+"/other","kyc"]){
    assert.throws(()=>assignmentFolder(id,assignment));
    assert.throws(()=>assignmentFolder(provider,id));
  }
  for(const slot of [null,"0","4","00","2.jpg","1/other"])assert.equal(evidenceFile(slot),null);
  assert.equal(evidenceFile("2"),"2.jpg");
  assert.equal(evidenceBytes(Buffer.from("not a JPEG file".repeat(10)).toString("base64")),null);
  assert.equal(evidenceBytes("a".repeat(1398108)),null);
});

const housing={id:assignment,title:"  Studio  ",city:"Douala",description:"Centre",
  priceAmount:75000,serviceCapacity:2,status:"PAUSED",updatedAt:"2026-12-24T12:30:00.456123+00:00"};

test("J034 optimistic version and allowed changes only",()=>{
  const update=housingUpdate({...housing,providerId:"other",serviceType:"TRANSPORT",currency:"USD"});
  assert.equal(update.updatedAt,housing.updatedAt);
  assert.deepEqual(update.patch,{title:"Studio",city:"Douala",description:"Centre",
    priceAmount:75000,serviceCapacity:2,status:"PAUSED"});
  for(const patch of [{id:"bad"},{status:"ARCHIVED"},{priceAmount:-1},{serviceCapacity:2.2},{title:" "},{city:""},{updatedAt:""}])
    assert.equal(housingUpdate({...housing,...patch}),null);
  assert.equal(housingUpdate({...housing,status:"ACTIVE"}).patch.status,"ACTIVE");
});
