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
