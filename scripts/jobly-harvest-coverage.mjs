// Node 22+ --experimental-strip-types. Local inventory only, no remote requests.
import {SOURCE_REGISTRY as registry,AFRICA_COUNTRIES} from "../supabase/functions/discover-jobs/source-registry.ts";
import {coverage,goal} from "./jobly-harvest-plan.mjs";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
const workflow=readFileSync(new URL("../.github/workflows/africa-shadow-crawl.yml",import.meta.url),"utf8");
const countries=AFRICA_COUNTRIES.map(c=>c.code);
const declared=workflow.match(/^\s*COUNTRIES:.*?'([A-Z,]+)'/m)?.[1]?.split(",")??[];
assert.deepEqual([...countries].sort(),declared.sort(),"country set differs");
const lists=[...workflow.matchAll(/^\s*SOURCE_KEYS:.*?'([a-z0-9_]+,[a-z0-9_,]+)'/gm)].map(m=>m[1].split(","));
assert.equal(lists.length,3,"check crawl / ingest / process defaults");
const [keys,...others]=lists;
for(const list of others)assert.deepEqual(list,keys);
assert.ok(keys.length>0&&keys.length<=20&&new Set(keys).size===keys.length);
for(const key of keys)assert.ok(registry.some(s=>s.key===key&&s.enabled&&s.status==="active"&&!s.shadowCrawlEligible),"check active key "+key);
const rows=coverage(registry,countries,keys);
const gaps=rows.filter(r=>!r.scheduled).map(r=>r.country);
console.log(JSON.stringify({monthlyDistinctGoal:goal,registry:registry.length,scheduledKeys:keys.length,
  countriesWithScheduledSource:rows.length-gaps.length,unscheduled:gaps,rows}));
