import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import config from "../next.config.mjs";
const source = path => readFileSync(new URL("../"+path,import.meta.url),"utf8");
test("B7 inventory preserves all 25 source pages, no green by inference",()=>{
 const registry=JSON.parse(source("docs/design/native-route-register-20261210.json"));
 const pages=registry.pages.filter(p=>p.bulk==="B7");
 assert.equal(pages.length,25);
 assert.equal(new Set(pages.map(p=>p.route)).size,25);
 for(const page of pages) assert.ok(source(page.source).length>0,page.route);
});
test("admin shell revalidates permission and invalidates stale session projections",()=>{
 const s=source("components/admin/AdminShell.tsx");
 assert.match(s,/body\.user\?\.role !== "ADMIN"/);
 assert.match(s,/body\.capabilities\?\.canSwitchAdmin/);
 assert.match(s,/epochRef\.current === authEpoch/);
 assert.match(s,/verifiedEpoch!==authEpoch/);
 assert.match(s,/controller\.abort\(\)/);
 assert.match(s,/session\.data\.session\?\.access_token !== token/);
});
test("support workspace is owner scoped; writes require fresh matching session",()=>{
 const s=source("app/support/page.tsx");
 assert.ok(s.includes('key={identity.owner+":"+identity.generation}'));
 assert.equal((s.match(/session\.data\.session\?\.user\.id !== owner \|\| session\.data\.session\.access_token !== token/g)||[]).length,2);
 const api=source("app/api/support/tickets/route.ts");
 assert.ok(api.includes('.eq("requesterUserId", user.id)'));
 assert.ok(api.includes('.eq("isInternal", false)'));
});
test("share routes use no-store, no-referrer and noindex on document responses",async()=>{
 const rules=await config.headers();
 for(const route of ["/shared/analytics/:token","/public/recruitment-listing/:token","/cv/share/:token"]){
  const rule=rules.find(r=>r.source===route);
  assert.ok(rule,route);
  const headers=Object.fromEntries(rule.headers.map(h=>[h.key.toLowerCase(),h.value]));
  assert.match(headers["cache-control"],/private, no-store/);
  assert.equal(headers["referrer-policy"],"no-referrer");
  assert.match(headers["x-robots-tag"],/noindex/);
 }
});
test("shared analytics drops obsolete reports and expires views",()=>{
 const s=source("app/shared/analytics/[token]/page.tsx");
 assert.ok(s.includes("request===generation"));
 assert.ok(s.includes("view.token===token"));
 assert.ok(s.includes("expiry<=Date.now()"));
 assert.ok(s.includes("expiryTimer=setTimeout"));
 for(const event of ["pagehide","pageshow","visibilitychange","offline","online"])assert.ok(s.includes('"'+event+'"'),event);
});
