// B9 release evidence gate. No network, deployment, credentials or production writes.
// Usage: node scripts/jobly-b9-release-gate.mjs <candidate-sha> <attestation.json>
// This gate validates completeness and SHA consistency, not authenticity of external proofs.
import { readFileSync } from "node:fs";
function audit(reg, candidate, attestation) {
  const errors=[];
  const sha=/^[a-f0-9]{40}$/;
  if(!sha.test(candidate||""))errors.push("CANDIDATE_SHA_INVALID");
  const pages=Array.isArray(reg?.pages)?reg.pages:[];
  const apis=Array.isArray(reg?.apis)?reg.apis:[];
  if(pages.length<117||new Set(pages.map(p=>p.route)).size!==pages.length||pages.some(p=>!p.route||!p.source||!p.blob))errors.push("PAGE_INVENTORY_INCOMPLETE");
  if(apis.length<217||new Set(apis.map(p=>p.route)).size!==apis.length||apis.some(p=>!p.route||!p.source||!p.blob))errors.push("API_INVENTORY_INCOMPLETE");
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
 console.log(JSON.stringify(result, null, 2));
 process.exitCode = result.ready ? 0 : 1;
} catch (error) { console.error("B9 gate failed:", error.message); process.exitCode=1; }
