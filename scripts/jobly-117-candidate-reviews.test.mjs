import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { runInNewContext } from "node:vm";

const authId = "11111111-1111-4111-8111-111111111111";
const accountId = "22222222-2222-4222-8222-222222222222";
const applicationId = "33333333-3333-4333-8333-333333333333";
const recruitmentId = "44444444-4444-4444-8444-444444444444";
const reviewId = "55555555-5555-4555-8555-555555555555";
const ratings = { processRating: 5, experienceRating: 4, joblyRating: 3, recommendation: false, comment: "Avis" };

function route(name, db, state) {
  const source = readFileSync("app/api/recruitment360/" + name + "/route.ts", "utf8")
    .replace(/^import .*$/gm, "").replace(/^export /gm, "");
  return runInNewContext(stripTypeScriptTypes(source, { mode: "transform" }) + "\n;({GET,POST})", {
    NextResponse: Response, adminClient: () => db, getAuthUser: async () => state.auth,
    ensureUser: async () => state.user,
  });
}

function fixture() {
  // The server creates Application.userId from User.id, independently of Supabase Auth.
  const app = { id: applicationId, userId: accountId, recruiterJobId: "job", recruitment360Status: "HIRED" };
  const recruitment = { id: recruitmentId, recruiterJobId: "job" };
  const own = { id: reviewId, applicationId, recruitmentId, reviewerUserId: accountId, reviewerRole: "TALENT", status: "PENDING", ...ratings };
  const tables = { Application: [app], Recruitment360: [recruitment], RecruitmentReview: [] };
  const state = { auth: { id: authId }, user: { authUserId: authId, id: accountId }, app, own, calls: [], reads: 0 };
  const db = {
    from(name) {
      if (name === "RecruitmentReview") state.reads++;
      let rows = tables[name], fields;
      return {
        select(columns) { fields = columns.split(","); return this; },
        eq(key, value) { rows = rows.filter(row => row[key] === value); return this; },
        async maybeSingle() { return { data: rows[0] ?? null }; },
        then(resolve) {
          if (state.readError) return resolve({ error: { message: "PRIVATE" } });
          resolve({ data: rows.map(row => Object.fromEntries(fields.map(key => [key, row[key]]))) });
        },
      };
    },
    async rpc(name, args) {
      state.calls.push([name, { ...args }]);
      if (args.p_application_id !== app.id || args.p_actor_user_id !== app.userId) return { error: { message: "FORBIDDEN" } };
      if (name === "recruitment360_lot6_get_workspace") return { data: { application: app, recruitment } };
      if (name !== "recruitment360_lot7_submit_review") throw new Error("Unexpected RPC");
      tables.RecruitmentReview = [own, ...[
        { reviewerUserId: authId }, { reviewerRole: "RECRUITER" },
        { applicationId: "another-application" }, { recruitmentId: "another-recruitment" },
      ].map(patch => ({ ...own, ...patch, comment: "PRIVATE" }))];
      return { data: { ...own, ...state.reply } };
    },
  };
  const decisions = route("decisions", db, state);
  const reports = route("reports", db, state);
  const nextUrl = { searchParams: new URLSearchParams({ applicationId, recruitmentId, candidate: "1" }) };
  state.open = () => decisions.GET({ nextUrl });
  state.read = () => reports.GET({ nextUrl });
  state.write = () => reports.POST({ json: async () => ({
    action: "candidateReview", applicationId, ...ratings, comment: "  Avis  ",
    reviewerRole: "RECRUITER", reviewerUserId: authId, p_actor_user_id: authId,
  }) });
  return state;
}

test("J051/J052 workspace, review and private readback use the same internal account", async () => {
  const s = fixture();
  const opened = await s.open();
  assert.equal(opened.status, 200);
  assert.equal((await opened.json()).workspace.application.id, applicationId);
  assert.deepEqual(await (await s.read()).json(), { reviews: [] });
  const ack = await s.write();
  assert.equal(ack.status, 200);
  assert.deepEqual(await ack.json(), { id: reviewId, status: "PENDING" });
  const actor = { p_application_id: applicationId, p_actor_user_id: accountId };
  assert.deepEqual(s.calls, [
    ["recruitment360_lot6_get_workspace", actor],
    ["recruitment360_lot7_submit_review", { ...actor, p_reviewer_role: "TALENT",
      p_process_rating: 5, p_experience_rating: 4, p_jobly_rating: 3, p_recommendation: false, p_comment: "Avis" }],
  ]);
  const saved = await s.read();
  assert.equal(saved.status, 200);
  assert.match(saved.headers.get("cache-control"), /private, no-store/);
  assert.deepEqual(await saved.json(), { reviews: [{ id: reviewId, applicationId, ...ratings, status: "PENDING" }] });
});

test("J051/J052 deny unrelated applications and mismatched sessions before review access", async () => {
  for (const change of [s => { s.app.userId = authId; }, s => { s.user.authUserId = "other"; }, s => { s.app.userId = "other"; }]) {
    const s = fixture();
    change(s);
    assert.equal((await s.write()).status, 403);
    assert.equal((await s.read()).status, 403);
    assert.equal(s.calls.length, 0);
    assert.equal(s.reads, 0);
  }
});

test("J052 refuse unfinished applications, inconsistent acknowledgements and unavailable readback", async () => {
  const s = fixture();
  s.app.recruitment360Status = "INTERVIEW";
  assert.equal((await s.write()).status, 409);
  assert.equal(s.calls.length, 0);
  for (const status of ["REJECTED", "WITHDRAWN", "OFFER_DECLINED"]) {
    s.app.recruitment360Status = status;
    assert.equal((await s.write()).status, 200);
  }
  for (const reply of [{ reviewerUserId: authId }, { reviewerRole: "RECRUITER" }, { applicationId: "other" }, { status: "PUBLISHED" }]) {
    s.reply = reply;
    assert.equal((await s.write()).status, 502);
  }
  s.readError = true;
  const result = await s.read();
  assert.equal(result.status, 503);
  assert.deepEqual(await result.json(), { ok: false });
});
