import test from "node:test";
import assert from "node:assert/strict";
import {execFileSync,spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
const root=fileURLToPath(new URL("../",import.meta.url));
const candidate=execFileSync("git",["rev-parse","HEAD"],{cwd:root,encoding:"utf8"}).trim();
function run(sha){const result=spawnSync(process.execPath,["scripts/jobly-b9-release-gate.mjs",sha],{cwd:root,encoding:"utf8"});assert.equal(result.status,1,result.stderr||result.stdout);return JSON.parse(result.stdout)}
test("B9 validates exact checked-out source inventory and refuses absent proof",()=>{
 const r=run(candidate);assert.equal(r.ready,false);assert.ok(r.sourceInventory.valid);
 assert.equal(r.sourceInventory.pages,117);assert.equal(r.sourceInventory.apis,218);
 assert.ok(r.errors.includes("RESERVATIONS_OR_SHA_UNVERIFIED"));assert.ok(r.errors.includes("PAGE_PARITY_OPEN"));assert.ok(r.errors.includes("API_CONTRACTS_OPEN"));assert.ok(r.errors.includes("LOT_GATE_OPEN"));assert.ok(r.errors.includes("EVIDENCE_GATE_OPEN"));
 assert.equal(r.openPages.length,117);assert.equal(r.openApis.length,218);
});
test("B9 refuses a candidate other than the actual checked-out HEAD",()=>{
 const fake=candidate==="0".repeat(40)?"1".repeat(40):"0".repeat(40);
 assert.ok(run(fake).errors.includes("CANDIDATE_HEAD_MISMATCH"));
});
