import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {createRequire} from "node:module";
import {resolve} from "node:path";
import ts from "typescript";

// Compile the repository sources untouched. Only the authentication and Supabase
// interfaces are replaced. Neither a network client nor a live credential is used.
const require=createRequire(import.meta.url);
const {NextRequest}=require("next/server");
process.env.JOBLY_PUBLIC_URL="https://jobly.invalid";
process.env.JOBLY_LISTING_PUBLIC_LINK_TTL_HOURS="24";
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
const renderer=compile("lib/recruitment360/officialListing.ts");
const origin="https://ofqqrryamslxoqkklraw.supabase.co";
const bucket="recruitment-listings";
const route="https://jobly.invalid/api/recruitment360/listings";
const payload={recruitmentId:"hire1",versionId:"ver1",stage:"CV",format:"PDF",language:"fr"};
function fixture(actor="owner"){
  const tables={
    RecruitmentRole:[{userId:"owner",recruitmentId:"hire1",role:"OWNER"},{userId:"jury",recruitmentId:"hire1",role:"JURY"}],
    Recruitment360:[{id:"hire1",recruiterJobId:"job1",currentState:"CV",version:1}],
    RecruitmentAnnouncementVersion:[{id:"ver1",recruitmentId:"hire1",versionNumber:1,status:"PUBLISHED",title:"Logistics"}],
    RecruiterJob:[{id:"job1",recruiterUserId:"owner",companyName:"Demo Office",location:"Douala",title:"Logistics"}],
    RecruitmentListingImmutableBlock:[],RecruitmentListingExport:[],
    Application:[],RecruitmentShortlist:[],Profile:[],RecruitmentTestSession:[],RecruitmentApplicationState:[],
    RecruitmentInterview:[],RecruitmentDecision:[],RecruitmentListingErratum:[]
  };
  for(const [id,consent,name,status,retained] of [
    ["11111111",true,"Alice Demo","SUBMITTED",true],
    ["22222222",false,"Never Expose","SUBMITTED",true],
    ["33333333",true,"Withdrawn Demo","WITHDRAWN",true],
    ["44444444",true,"Unselected Demo","SUBMITTED",false],
    ["55555555",true,null,"SUBMITTED",true]
  ]){
    tables.Application.push({id,userId:id,recruiterJobId:"job1",status,officialListingConsent:consent,officialListingDisplayName:name});
    tables.Profile.push({userId:id,firstName:id==="55555555"?"Martin":"Secret",lastName:"Demo"});
    if(retained)tables.RecruitmentShortlist.push({applicationId:id,recruitmentId:"hire1",status:"SHORTLISTED"});
  }
  const objects=new Map(),tickets=new Map();
  let links=0;
  const db={
    from(table){
      assert.ok(Object.hasOwn(tables,table),table);
      let rows=tables[table].slice();
      return {
        select(){return this;},order(){return this;},
        limit(n){rows=rows.slice(0,n);return this;},
        eq(k,v){rows=rows.filter(row=>row[k]===v);return this;},
        in(k,values){rows=rows.filter(row=>values.includes(row[k]));return this;},
        insert(v){assert.ok(["RecruitmentListingImmutableBlock","RecruitmentListingExport"].includes(table));rows=[{id:"insert1",...v}];tables[table].push(...rows);return this;},
        async maybeSingle(){assert.ok(rows.length<=1);return {data:rows[0]??null,error:null};},
        async single(){assert.equal(rows.length,1);return {data:rows[0],error:null};},
        then(yes,no){return Promise.resolve({data:rows,error:null}).then(yes,no);}
      };
    },
    async rpc(name,args){
      assert.equal(name,"recruitment360_lot11_create_public_link_v2");
      assert.equal(args.p_actor_user_id,"owner");
      assert.equal(args.p_version_id,"ver1");
      assert.equal(args.p_stage,"CV");
      links++;
      return {data:{token:"fixture-public",linkId:"link1",expiresAt:"2099-01-01T00:00:00Z"},error:null};
    },
    storage:{from(name){
      assert.equal(name,bucket);
      return {
        async upload(path,bytes,options){
          assert.equal(options.upsert,false);assert.equal(options.contentType,"application/pdf");
          assert.ok(!objects.has(path));objects.set(path,Buffer.from(bytes));return {error:null};
        },
        async createSignedUrl(path,seconds){
          assert.ok(objects.has(path));assert.equal(seconds,3600);
          const signedUrl=origin+"/storage/v1/object/sign/"+bucket+"/"+path+"?token=fake";
          tickets.set(signedUrl,path);
          return {data:{signedUrl},error:null};
        }
      };
    }}
  };
  const api=compile("app/api/recruitment360/listings/route.ts",{
    "../../../../lib/server-auth":{getAuthUser:async()=>actor?{id:actor}:null,ensureUser:async(_,u)=>u,adminClient:()=>db},
    "../../../../lib/recruitment360/officialListing":renderer
  });
  return {tables,objects,get links(){return links;},
    list:()=>api.GET(new NextRequest(route)),
    publish:(input=payload)=>api.POST(new NextRequest(route,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(input)})),
    download(url){const path=tickets.get(url);if(!path)throw Error("invalid ticket");return objects.get(path);}
  };
}

test("J103 denies anonymous, read-only jury and unrelated recruiter without publishing",async()=>{
  for(const [who,status] of [[null,401],["jury",403],["outsider",403]]){
    const f=fixture(who);
    assert.equal((await f.publish()).status,status);
    assert.equal(f.objects.size,0);assert.equal(f.links,0);
    assert.equal(f.tables.RecruitmentListingExport.length,0);
  }
});
test("J103 refuses an unrelated version before creating a public link",async()=>{
  const f=fixture();
  f.tables.RecruitmentAnnouncementVersion[0].recruitmentId="other";
  assert.equal((await f.publish()).status,404);
  assert.equal(f.links,0);assert.equal(f.objects.size,0);
});
test("J103 produces an Android-compatible signed PDF with consent, withdrawal and shortlist rules",async()=>{
  const f=fixture();
  const inventory=await (await f.list()).json();
  assert.equal(inventory.recruitments[0].versions[0].id,"ver1");
  const reply=await f.publish();
  const result=await reply.json();
  assert.equal(reply.status,200,JSON.stringify(result));
  assert.equal(result.ok,true);assert.equal(f.links,1);
  const record=result.export;
  assert.equal(record.status,"READY");
  assert.match(record.storagePath,/^hire1\/ver1\/[A-Za-z0-9_-]+\.pdf$/);
  assert.match(record.checksum,/^[a-f0-9]{64}$/);
  assert.equal(result.publicUrl,"https://jobly.invalid/public/recruitment-listing/fixture-public");
  assert.equal(result.downloadUrl,origin+"/storage/v1/object/sign/"+bucket+"/"+record.storagePath+"?token=fake");
  assert.throws(()=>f.download(result.downloadUrl+"tampered"));
  const pdf=f.download(result.downloadUrl);
  assert.ok(pdf.length>6 && pdf.length<=3*1024*1024);
  assert.equal(pdf.subarray(0,5).toString(),"%PDF-");
  assert.equal(createHash("sha256").update(pdf).digest("hex"),record.checksum);
  const row=f.tables.RecruitmentListingExport[0];
  assert.equal(row.versionId,"ver1");assert.equal(row.createdByUserId,"owner");assert.equal(row.format,"PDF");
  assert.equal(row.metadata.candidateCount,3);assert.equal(row.metadata.stage,"CV");assert.equal(row.metadata.publicLinkId,"link1");
  const text=execFileSync("pdftotext",["-","-"],{input:pdf,encoding:"utf8"}).replace(/\s+/g," ");
  assert.match(text,/Alice Demo/);assert.match(text,/Martin Demo/);assert.match(text,/JOB-22222222/);
  assert.doesNotMatch(text,/Never Expose|Secret|Withdrawn Demo|Unselected Demo|JOB-33333333|JOB-44444444/);
});
