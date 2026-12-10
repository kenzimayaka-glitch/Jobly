import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {eventMediaPath,eventMediaUrl,ownsEventMedia,eventMediaTtl,gmailApplicationOwnerAllowed} from "../lib/b5-release-boundaries.ts";
const a="12345678-1234-1234-1234-123456789012",b="87654321-1234-1234-1234-123456789012",p=a+"/"+b+".png";
test("Event private media reference is canonical and owner-bound",()=>{assert.equal(eventMediaPath(eventMediaUrl(p)),p);assert.equal(ownsEventMedia(p,a),true);assert.equal(ownsEventMedia(p,b),false);for(const x of ["https://external.test/"+p,eventMediaUrl(a+"/../"+b+".png"),eventMediaUrl(p)+"&x=1",eventMediaUrl(a+"/"+b+".exe")])assert.equal(eventMediaPath(x),null);});
test("signed media expires no later than publication",()=>{assert.equal(eventMediaTtl("2026-01-01T00:00:30Z",Date.parse("2026-01-01T00:00:00Z")),30);assert.equal(eventMediaTtl("2026-01-01T00:20:00Z",Date.parse("2026-01-01T00:00:00Z")),60);assert.ok(eventMediaTtl("2025-12-31T23:59:59Z",Date.parse("2026-01-01T00:00:00Z"))<1);});
test("Gmail owner cannot be inferred from unrelated recruiter jobs",()=>{const base={sourceType:"GMAIL",hasRecruiterJob:false,jobOwnerId:null,sourceRecruiterUserId:null};assert.equal(gmailApplicationOwnerAllowed(base,a),false);assert.equal(gmailApplicationOwnerAllowed({...base,sourceRecruiterUserId:a},a),true);assert.equal(gmailApplicationOwnerAllowed({...base,sourceRecruiterUserId:b},a),false);assert.equal(gmailApplicationOwnerAllowed({...base,hasRecruiterJob:true,jobOwnerId:a},a),true);assert.equal(gmailApplicationOwnerAllowed({...base,hasRecruiterJob:true,jobOwnerId:b,sourceRecruiterUserId:a},a),false);});
test("no public upload and no manufactured Mobility payment",()=>{const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");const media=read("app/api/events/media/route.ts");assert.doesNotMatch(media,/getPublicUrl/);assert.match(media,/config.data\?\.public!==false/);assert.match(media,/eq\("status","PUBLISHED"\)/);assert.match(media,/createSignedUrl\(raw,ttl\)/);const pass=read("app/api/mobility/admin/generate-pass/route.ts");assert.doesNotMatch(pass,/\.update\(/);assert.match(pass,/rpc\("mobility_issue_pass"/);assert.match(pass,/randomBytes\(16\)/);});

test("private event storage reconciliation matches every accepted media type and size",()=>{
  const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
  const media=read("lib/eventMedia.ts");
  const mimeBlock=media.match(/const MIME_EXTENSIONS:[^=]+=\s*\{([^}]+)\}/s);
  assert.ok(mimeBlock,"Media type contract must remain explicit");
  const accepted=[...mimeBlock[1].matchAll(/"([^"]+)"\s*:/g)].map(m=>m[1]).sort();
  const preflight=read("scripts/jobly-storage-reconciliation-preflight.sql");
  const bucket=preflight.match(/\('jobly-events',(\d+)::bigint,ARRAY\[([^\]]+)\]\)/);
  assert.ok(bucket,"Reviewed reconciliation contract must be present");
  assert.deepEqual([...bucket[2].matchAll(/'([^']+)'/g)].map(m=>m[1]).sort(),accepted);
  assert.equal(Number(bucket[1]),10*1024*1024);
  assert.match(read("lib/events.ts"),/EVENT_MEDIA_MAX_BYTES = 10 \* 1024 \* 1024/);
  const route=read("app/api/events/media/route.ts");
  assert.match(route,/file\.size>EVENT_MEDIA_MAX_BYTES/);
  assert.match(route,/inspectEventMedia\(bytes,file\.type\)/);
  assert.match(route,/contentType:inspected\.mimeType/);
  assert.match(route,/config\.data\?\.public!==false/);
});

test("original CV upload and read require private storage and owner-bound canonical paths",()=>{
  const route=readFileSync(new URL("../app/api/talent/cv/original/route.ts",import.meta.url),"utf8");
  const preflight=readFileSync(new URL("../scripts/jobly-storage-reconciliation-preflight.sql",import.meta.url),"utf8");
  assert.match(preflight,/\('talent-cvs',3145728::bigint,ARRAY\['application\/pdf'\]\)/);
  assert.match(route,/bytes\.length > 3 \* 1024 \* 1024/);
  assert.match(route,/contentType: "application\/pdf"/);
  assert.match(route,/config\.data\?\.public === false/);
  assert.equal((route.match(/!await hasPrivateCvBucket\(admin\)/g)||[]).length,2);
  assert.match(route,/ownsOriginalCvPath\(previousStoragePath, auth\.id\)/);
  assert.equal((route.match(/!ownsOriginalCvPath\(user\.cvOriginalStoragePath, auth\.id\)/g)||[]).length,2);
  assert.match(route,/if \(removed\.error\)/);
  const guard=route.match(/function ownsOriginalCvPath\(path: unknown, authUserId: string\): path is string \{([\s\S]*?)\n\}/);
  assert.ok(guard);
  // Execute the actual pure guard body on synthetic path strings.
  const owns=new Function("path","authUserId",guard[1]);
  const owner="11111111-1111-1111-1111-111111111111", file="22222222-2222-2222-2222-222222222222.pdf";
  assert.equal(owns(owner+"/"+file,owner),true);
  for(const bad of ["other/"+file,owner+"/../"+file,owner+"/"+file+"/x",owner+"/x.pdf",null,owner+"/"+file+".exe"]) assert.equal(owns(bad,owner),false);
});

test("photo privacy requires owner-bound path and explicit current consent",async()=>{
 const {photoLocation,publicPhotoUrl,publicPhotoAllowed,ownerPhotoUrls}=await import("../lib/profile-photo-privacy.ts");
 const id="synthetic-user",owner="11111111-1111-1111-1111-111111111111",path=owner+"/22222222-2222-2222-2222-222222222222.jpg";
 const base={id,authUserId:owner,profilePhotoStoragePath:path,profilePhotoVisibility:"PRIVATE",profilePhotoConsentAt:null,profilePhotoUrl:null};
 assert.equal(photoLocation(path,owner).bucket,"profile-photos-private");
 for(const invalid of ["other/"+path,owner+"/../secret.jpg",owner+"/evil.svg",owner+"/x.jpg","legacy:"+owner+"/../secret",null])assert.equal(photoLocation(invalid,owner),null);
 assert.equal(photoLocation("legacy:"+owner+"/archived_test",owner).bucket,"profile-photos");
 assert.equal(publicPhotoAllowed(base),false);
 const published={...base,profilePhotoVisibility:"PUBLIC",profilePhotoConsentAt:"2026-12-10T00:00:00Z",profilePhotoUrl:publicPhotoUrl(id)};
 assert.equal(publicPhotoAllowed(published),true);
 assert.equal(publicPhotoAllowed({...published,profilePhotoConsentAt:null}),false);
 assert.equal(publicPhotoAllowed({...published,profilePhotoVisibility:"PRIVATE"}),false);
 assert.equal(publicPhotoAllowed({...published,profilePhotoStoragePath:"legacy:"+owner+"/archived_test"}),false);
 assert.equal(publicPhotoAllowed({...published,profilePhotoUrl:"https://example.test/raw"}),false);
 assert.equal(publicPhotoUrl("../other"),null);
 const calls=[];
 const db={storage:{getBucket:async()=>({data:{public:false}}),from:bucket=>({createSignedUrl:async(p,ttl)=>{calls.push({bucket,p,ttl});return {data:{signedUrl:"signed"}}}})}};
 const urls=await ownerPhotoUrls(db,base);assert.equal(urls.visibility,"PRIVATE");assert.equal(urls.url,"signed");
 assert.deepEqual(calls.map(x=>x.ttl),[60,60]);
 await assert.rejects(()=>ownerPhotoUrls({storage:{getBucket:async()=>({data:{public:true}})}},base),/private/);
 const route=readFileSync(new URL("../app/api/auth/profile-photo/route.ts",import.meta.url),"utf8");
 assert.match(route,/body\.consent!==true/);
 assert.match(route,/profilePhotoVisibility:"PRIVATE",profilePhotoConsentAt:null/);
 assert.match(route,/!latest\|\|!publicPhotoAllowed\(latest\)/);
 assert.doesNotMatch(route,/getPublicUrl\(|public:\s*true/);
});
