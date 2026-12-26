import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { runInNewContext } from "node:vm";
import crypto from "node:crypto";

function post(path, bindings) {
  const source = readFileSync("app/api/" + path + "/route.ts", "utf8")
    .replace(/^import .*$/gm, "").replace(/^export /gm, "");
  const code = stripTypeScriptTypes(source, {mode:"transform"});
  return runInNewContext(code + "\n;POST", {NextResponse:Response, crypto, ...bindings});
}

function accounts(fail = false) {
  const inserted = {}, removed = [], calls = [];
  const db = {
    auth: { admin: {
      inviteUserByEmail: async () => ({data:{user:{id:"invited"}}}),
      deleteUser: async id => { removed.push(["auth", id]); },
    } },
    from(table) {
      calls.push(table);
      return {
        select() { return this; },
        eq(key, value) { if (this.removing) removed.push([table, key, value]); return this; },
        ilike() { return this; },
        async maybeSingle() { return {data:table === "AdminIdentity" ? {active:true} : null}; },
        insert(body) {
          if (table === "AdminManagedAccount" && fail) return {error: {message:"test"}};
          assert.equal(inserted[table], undefined);
          inserted[table] = body;
          return this;
        },
        async single() { return { data: inserted[table] }; },
        delete() { this.removing = true; return this; },
      };
    },
  };
  const create = post("admin/accounts", {
    adminClient: () => db, ensureUser: async () => ({id:"admin", role:"ADMIN"}),
    getAuthUser: async () => ({id:"auth-admin"}), MANAGED_ACTIVATION_ENABLED:false,
  });
  return {
    inserted, removed, calls,
    run: () => create({json: async () => ({
      accountType:"PARTNER", email:"test@example.invalid", firstName:"Ada", lastName:"Test",
      organizationName:"Test school", organizationType:"UNIVERSITY", city:"Douala",
    })}),
  };
}

test("Managed partner retains one referral, pending KYC and the full organization type", async () => {
  const f = accounts();
  const result = await f.run();
  assert.equal(result.status, 201);
  const { User, Partner, AdminManagedAccount, AuditLog } = f.inserted;
  assert.equal(Partner.userId, User.id);
  assert.equal(Partner.kycStatus, "PENDING");
  assert.match(Partner.referralCode, /^JBLY-[A-Z0-9]{6}$/);
  assert.equal(AdminManagedAccount.userId, User.id);
  assert.equal(AdminManagedAccount.organizationType, "UNIVERSITY");
  assert.equal(AdminManagedAccount.city, "Douala");
  assert.equal(AuditLog.userId, "admin");
  assert.equal(AuditLog.entityId, User.id);
  assert.equal(f.calls.includes("PartnerExtended"), false);
});

test("Managed partner rollback targets only the newly created account", async () => {
  const f = accounts(true);
  assert.equal((await f.run()).status, 500);
  const id = f.inserted.User.id;
  assert.ok(f.removed.some(([name, key, value]) => name === "Partner" && key === "userId" && value === id));
  assert.ok(f.removed.some(([name, key, value]) => name === "User" && key === "id" && value === id));
  assert.ok(f.removed.some(([name, ref]) => name === "auth" && ref === "invited"));
  assert.equal(f.calls.includes("PartnerExtended"), false);
  assert.equal(f.inserted.AuditLog, undefined);
});

test("Career review uses the actual completion date of legacy missions", async () => {
  const recent = new Date(Date.now() - 86400000).toISOString();
  const missions = [
    {status:"COMPLETED", completedAt:recent, updatedAt:null},
    {status:"COMPLETED", completedAt:"2001-01-01", updatedAt:recent},
    {status:"COMPLETED", completedAt:null, updatedAt:null},
    {status:"ACCEPTED", updatedAt:recent},
  ];
  const create = post("career-journey", {
    getCareerJourneyEntitlements: async () => ({canPeriodicReview:true}),
    enforceCareerReviewLimit: async () => null,
    getOrCreateJourney: async () => ({
      user:{id:"a"}, journey:{id:"j", reviewFrequency:"WEEKLY", consentFollowUp:true}, missions,
      supabase:{from(table) {
        assert.equal(table, "CareerReview");
        return {insert(data) { return {select() { return {single: async () => ({data})}; }}; }};
      }},
    }),
  });
  const result = await create({json:async () => ({action:"CREATE_REVIEW", expectedFrequency:"WEEKLY"})});
  assert.equal(result.status, 200);
  const {review} = await result.json();
  assert.equal(review.completedMissions, 1);
  assert.equal(review.pendingMissions, 1);
});
