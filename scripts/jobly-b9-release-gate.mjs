// B9 release evidence gate. No network, deployment, credentials or production writes.
// Usage: node scripts/jobly-b9-release-gate.mjs <candidate-sha> <attestation.json>
// This gate validates completeness and SHA consistency, not authenticity of external proofs.
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
const root=fileURLToPath(new URL("../",import.meta.url));
const gitBlob=bytes=>createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
function sourceInventory(reg){
 const files=readdirSync(join(root,"app"),{recursive:true,withFileTypes:true})
  .filter(x=>x.isFile()).map(x=>"app/"+join(x.parentPath??x.path,x.name).slice(join(root,"app").length+1).replaceAll("\\","/"));
 const pages=files.filter(x=>/^app\/(?:.*\/)?page\.(tsx|ts|jsx|js)$/.test(x));
 const apis=files.filter(x=>/^app\/api\/(?:.*\/)?route\.(tsx|ts|jsx|js)$/.test(x));
 const equal=(actual,rows)=>actual.length===rows.length&&new Set(rows.map(x=>x.source)).size===rows.length&&actual.every(x=>rows.some(row=>row.source===x));
 const valid=(actual,rows)=>equal(actual,rows)&&rows.every(row=>gitBlob(readFileSync(join(root,row.source)))===row.blob);
 return {pages:pages.length,apis:apis.length,valid:valid(pages,reg.pages??[])&&valid(apis,reg.apis??[])};
}
function audit(reg, candidate, attestation) {
  const errors=[];
  const sha=/^[a-f0-9]{40}$/;
  if(!sha.test(candidate||""))errors.push("CANDIDATE_SHA_INVALID");
  const pages=Array.isArray(reg?.pages)?reg.pages:[];
  const apis=Array.isArray(reg?.apis)?reg.apis:[];
  if(pages.length<117||new Set(pages.map(p=>p.route)).size!==pages.length||pages.some(p=>!p.route||!p.source||!p.blob))errors.push("PAGE_INVENTORY_INCOMPLETE");
  if(apis.length<218||new Set(apis.map(p=>p.route)).size!==apis.length||apis.some(p=>!p.route||!p.source||!p.blob))errors.push("API_INVENTORY_INCOMPLETE");
  const required=["B0","B1","B2","B3","B4","B5","B6","B7","B8","B9"];
  const dimensions=["route-role-platform-parity","web-ci","android-ci","hosted-e2e","accessibility-locales","offline-performance","security-data-concurrency","backup-restore","release-rollback","contradictory-review"];
  const valid=e=>e?.status==="PASS"&&e.sha===candidate&&typeof e.proof==="string"&&/^https:\/\//.test(e.proof)&&typeof e.environment==="string"&&e.environment.trim().length>0;
  const openPages=pages.filter(p=>!valid(attestation?.pages?.[p.route])||p.android!=="QUALIFIED").map(p=>p.route);
  if(openPages.length)errors.push("PAGE_PARITY_OPEN");
  const openApis=apis.filter(p=>!valid(attestation?.apis?.[p.route])).map(p=>p.route);
  if(openApis.length)errors.push("API_CONTRACTS_OPEN");
  const openLots=required.filter(l=>!valid(attestation?.lots?.[l]));
  const openDimensions=dimensions.filter(d=>!valid(attestation?.dimensions?.[d]));
  if(openLots.length)errors.push("LOT_GATE_OPEN");
  if(openDimensions.length)errors.push("EVIDENCE_GATE_OPEN");
  if(attestation?.candidate!==candidate||!Array.isArray(attestation?.blockingReservations)||attestation.blockingReservations.length!==0)errors.push("RESERVATIONS_OR_SHA_UNVERIFIED");
  return {ready:errors.length===0,errors,openPages,openApis,openLots,openDimensions};
}
try {
 const [candidate, path] = process.argv.slice(2);
 const reg = JSON.parse(readFileSync(new URL("../docs/design/native-route-register-20261210.json", import.meta.url), "utf8"));
 const attestation = path ? JSON.parse(readFileSync(path, "utf8")) : {};
 const result = audit(reg, candidate, attestation);
 const head=execFileSync("git",["rev-parse","HEAD"],{cwd:root,encoding:"utf8"}).trim();
 const source=sourceInventory(reg);
 result.sourceInventory=source;
 if(head!==candidate)result.errors.push("CANDIDATE_HEAD_MISMATCH");
 if(!source.valid)result.errors.push("SOURCE_INVENTORY_MISMATCH");
 result.ready=result.errors.length===0;
 console.log(JSON.stringify(result, null, 2));
 process.exitCode = result.ready ? 0 : 1;
} catch (error) { console.error("B9 gate failed:", error.message); process.exitCode=1; }
