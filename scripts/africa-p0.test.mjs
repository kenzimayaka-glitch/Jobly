import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolveEffectivePublicationDate } from "../supabase/functions/_shared/job-freshness.ts";
const NOW="2026-11-02T12:00:00.000Z";
test("real source date remains fresh within two calendar months",()=>{
 const r=resolveEffectivePublicationDate({sourcePublishedAt:"2026-09-20T12:00:00.000Z",firstHarvestAt:"2026-11-01T12:00:00.000Z",createdAt:"2026-11-01T12:00:00.000Z",deadline:null,now:NOW});
 assert.equal(r.visible,true);assert.equal(r.publicationDateEstimated,false);assert.equal(r.publicationDateSource,"SOURCE");
 assert.equal(r.effectivePublishedAt,"2026-09-20T12:00:00.000Z");
});
test("real source date older than two calendar months is excluded",()=>{
 const r=resolveEffectivePublicationDate({sourcePublishedAt:"2026-08-31T12:00:00.000Z",firstHarvestAt:"2026-11-01T12:00:00.000Z",createdAt:"2026-11-01T12:00:00.000Z",deadline:null,now:NOW});
 assert.equal(r.visible,false);assert.equal(r.rejectionCode,"SOURCE_PUBLICATION_OVER_2_MONTHS");
});
test("first harvest is the first fallback and is limited to 30 days",()=>{
 const r=resolveEffectivePublicationDate({sourcePublishedAt:null,firstHarvestAt:"2026-10-20T12:00:00.000Z",createdAt:"2026-10-01T12:00:00.000Z",deadline:null,now:NOW});
 assert.equal(r.visible,true);assert.equal(r.publicationDateEstimated,true);assert.equal(r.publicationDateSource,"FIRST_HARVEST");
 assert.equal(r.effectivePublishedAt,"2026-10-20T12:00:00.000Z");
});
test("Job.createdAt is the last fallback and is limited to 30 days",()=>{
 const r=resolveEffectivePublicationDate({sourcePublishedAt:null,firstHarvestAt:null,createdAt:"2026-10-01T12:00:00.000Z",deadline:null,now:NOW});
 assert.equal(r.visible,false);assert.equal(r.publicationDateSource,"JOB_CREATED_AT");assert.equal(r.rejectionCode,"ESTIMATED_PUBLICATION_OVER_30_DAYS");
});
test("expired source deadline excludes the offer",()=>{
 const r=resolveEffectivePublicationDate({sourcePublishedAt:"2026-10-30T12:00:00.000Z",firstHarvestAt:null,createdAt:"2026-10-30T12:00:00.000Z",deadline:"2026-11-01T23:59:59.000Z",now:NOW});
 assert.equal(r.visible,false);assert.equal(r.rejectionCode,"DEADLINE_PASSED");
});
test("missing dates are not fabricated",()=>{
 const r=resolveEffectivePublicationDate({sourcePublishedAt:null,firstHarvestAt:null,createdAt:"",deadline:null,now:NOW});
 assert.equal(r.visible,false);assert.equal(r.effectivePublishedAt,null);assert.equal(r.publicationDateEstimated,false);
});
test("Talent GET remains read-only and excludes expired offers",()=>{
 const source=readFileSync(new URL("../app/api/jobs/route.ts",import.meta.url),"utf8");
 const start=source.indexOf("export async function GET");assert.notEqual(start,-1);
 const body=source.slice(start);
 assert.doesNotMatch(body,/\bensureUser\s*\(/);
 assert.doesNotMatch(body,/\.from\(["'][^"']+["']\)\s*\.(?:insert|update|upsert|delete)\s*\(/);
 assert.match(body,/ranked\.filter\(job=>job\.isVisible\)/);
});


test("scheduled production harvest is restricted to the approved first 20 sources", () => {
  const workflow = readFileSync(new URL("../.github/workflows/africa-shadow-crawl.yml", import.meta.url), "utf8");
  const processor = readFileSync(new URL("../.github/workflows/africa-harvest-processor.yml", import.meta.url), "utf8");
  const expectedSources = [
    "inep_mozambique", "lmis_sl", "nelex_ng", "ajira_portal", "sica_anpe_bj",
    "zimbabwe_psc_erecruitment", "anpe_bj", "anpe_bf", "anpe_ne", "anpetogo",
    "essa_sa", "hrjobs_liberia", "iefp_cv", "kenya_psc_jobs", "oppz_zambia_jobs",
    "onem_app_cd", "senjob_sn", "south_africa_gov_jobs", "beta_mauritania", "botswana_mof_recruitment"
  ];
  assert.equal(expectedSources.length, 20);
  assert.ok(workflow.includes("pull_request:"));
  assert.ok(workflow.includes("if: github.event_name != 'pull_request'"));
  assert.ok(workflow.includes("workflow_dispatch:"));
  assert.ok(workflow.includes("apply:"));
  assert.ok(workflow.includes("github.event_name == 'workflow_dispatch' && inputs.apply == true"));
  assert.ok(workflow.includes("github.event_name == 'schedule'"));
  assert.ok(workflow.includes('allowed_sources = {x.strip() for x in os.environ["SOURCE_KEYS"].split(",") if x.strip()}'));
  for (const key of expectedSources) assert.ok(workflow.includes(key), `Missing approved source key: ${key}`);
  assert.ok(processor.includes("github.event_name == 'schedule'"));
  assert.ok(processor.includes("cancel-in-progress: false"));
});
test("future publication dates are rejected instead of becoming fresh offers",()=>{
 const r=resolveEffectivePublicationDate({sourcePublishedAt:"2026-11-03T12:00:00.000Z",firstHarvestAt:null,createdAt:"2026-11-01T12:00:00.000Z",deadline:null,now:NOW});
 assert.equal(r.visible,false);assert.equal(r.publishedInFuture,true);assert.equal(r.rejectionCode,"PUBLICATION_DATE_IN_FUTURE");
});


// Existing LOT-03/17 contract: exercise actual route handlers with isolated DB doubles.
async function loadB1Route(relativePath, mocks) {
  const { default: ts } = await import("typescript");
  const { runInNewContext } = await import("node:vm");
  const source = readFileSync(new URL(relativePath, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022
  } });
  const module = { exports: {} };
  class FixedDate extends Date {
    constructor(...args) { super(...(args.length ? args : [NOW])); }
    static now() { return Date.parse(NOW); }
  }
  runInNewContext(outputText, { module, exports: module.exports, URL, Date: FixedDate,
    require(name) { if (!(name in mocks)) throw new Error("Unexpected route import: " + name); return mocks[name]; }
  });
  return module.exports;
}

function routeDb(tables) {
  return { from(name) {
    if (!(name in tables)) throw new Error("Unexpected table: " + name);
    const rows = tables[name];
    const chain = {
      select() { return chain; }, eq() { return chain; }, in() { return chain; },
      order() { return chain; }, limit() { return chain; }, range() { return chain; }, gte() { return chain; },
      maybeSingle() { return Promise.resolve({ data: rows[0] ?? null, error: null }); },
      then(resolve, reject) { return Promise.resolve({ data: rows, error: null, count: rows.length }).then(resolve, reject); }
    };
    // No mutation methods: a GET which tries to mutate must fail the recipe.
    return chain;
  }};
}

const routeFreshness = { resolveEffectivePublicationDate: (input) =>
  resolveEffectivePublicationDate({ ...input, now: NOW }) };

async function detailB1(row, harvest = [], source = "discovery") {
  const db = routeDb({ Job: [row], JobHarvestCapture: harvest, RecruiterJob: [row] });
  const handler = await loadB1Route("../app/api/jobs/[id]/route.ts", {
    "next/server": { NextResponse: Response },
    "../../../../lib/server-auth": { adminClient: () => db },
    "../../../../lib/applicationEngine": { resolveApplicationContact: () => ({}) },
    "../../../../lib/jobContent": { parseJobDetailSections: () => ({ description: ["Synthetic"] }) },
    "../../../../lib/jobNormalizer": {
      normalizeJobContent: () => ({ application: [] }),
      normalizeJobIdentity: (input) => ({ ...input, companyName: input.companyName ?? null })
    },
    "../../../../lib/server-security": { enforceApiRateLimit: async () => null },
    "../../../../supabase/functions/_shared/job-freshness": routeFreshness,
  });
  return handler.GET(new Request("https://jobly.test/api/jobs/synthetic?source=" + source), { params: Promise.resolve({ id: "synthetic" }) });
}
const detailFixture = { id: "synthetic", title: "Synthetic", description: "Synthetic",
  createdAt: "2026-10-30T12:00:00.000Z", sourcePublishedAt: null, deadline: null,
  applicationReady: true, applicationProfile: {} };

test("LOT-03 detail handler uses first harvest and refuses expired estimated offer without mutation", async () => {
  const response = await detailB1(detailFixture, [{ discoveredAt: "2026-10-01T12:00:00.000Z" }]);
  assert.equal(response.status, 404);
});

test("LOT-03 detail handler preserves source date, estimated flag, and expired archive contract", async () => {
  const recent = await detailB1(detailFixture, [{ discoveredAt: "2026-10-20T12:00:00.000Z" }]);
  assert.equal(recent.status, 200);
  const recentBody = await recent.json();
  assert.equal(recentBody.job.publishedAt, "2026-10-20T12:00:00.000Z");
  assert.equal(recentBody.job.publicationDateEstimated, true);
  assert.equal(recentBody.job.publicationDateSource, "FIRST_HARVEST");
  const archived = await detailB1({ ...detailFixture, sourcePublishedAt: "2026-10-20T12:00:00.000Z", deadline: "2026-11-01T12:00:00.000Z" });
  assert.equal(archived.status, 200);
  const archivedBody = await archived.json();
  assert.equal(archivedBody.job.offerStatus, "EXPIRED");
  assert.equal(archivedBody.job.applicationReady, false);
  assert.equal(archivedBody.job.publicationDateEstimated, false);
  const future = await detailB1({ ...detailFixture, sourcePublishedAt: "2026-11-03T12:00:00.000Z" });
  assert.equal(future.status, 404);
});

test("LOT-03/17 recruiter offer is visible in detail and counted publicly under same two-month rule", async () => {
  const recruiter = { ...detailFixture, createdAt: "2026-09-20T12:00:00.000Z" };
  const detail = await detailB1(recruiter, [], "recruiter");
  assert.equal(detail.status, 200);
  const future = await detailB1({ ...recruiter, createdAt: "2026-11-03T12:00:00.000Z" }, [], "recruiter");
  assert.equal(future.status, 404);
  const handler = await loadB1Route("../app/api/public/home-stats/route.ts", {
    "next/server": { NextResponse: Response },
    "../../../../lib/server-auth": { adminClient: () => routeDb({ Job: [], JobHarvestCapture: [], RecruiterJob: [recruiter], Profile: [] }) },
    "../../../../supabase/functions/_shared/job-freshness": routeFreshness,
  });
  const response = await handler.GET();
  assert.equal(response.status, 200);
  assert.equal((await response.json()).offersCount, 1);
});

test("LOT-03 catalog fetches fallback harvests in bounded, paginated batches", () => {
  const source = readFileSync(new URL("../app/api/jobs/route.ts", import.meta.url), "utf8");
  assert.match(source, /fallbackJobIds\.slice\(index,index\+75\)/);
  assert.match(source, /\.range\(offset,offset\+harvestPageSize-1\)/);
  assert.match(source, /now:freshnessNowIso/);
  assert.match(source, /const platformExpired=job\.platformExpired/);
});
