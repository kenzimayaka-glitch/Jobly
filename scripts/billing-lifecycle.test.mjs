import test from "node:test";
import assert from "node:assert/strict";
import {
  isEligibleSubscription,
  isProductionRuntime,
  isDefinitiveProviderFailure,
  assertPaymentProviderReady,
} from "../lib/billingLifecycleCore.ts";

const now = Date.parse("2026-11-05T12:00:00.000Z");

test("ACTIVE rights require a known plan and a future period end", () => {
  assert.equal(isEligibleSubscription({
    planCode: "PREMIUM",
    status: "ACTIVE",
    currentPeriodEnd: "2026-11-06T12:00:00.000Z",
  }, now), true);
  assert.equal(isEligibleSubscription({
    planCode: "PREMIUM",
    status: "ACTIVE",
    currentPeriodEnd: "2026-11-05T11:59:59.000Z",
  }, now), false);
  assert.equal(isEligibleSubscription({
    planCode: "PREMIUM",
    status: "ACTIVE",
    currentPeriodEnd: null,
  }, now), false);
  assert.equal(isEligibleSubscription({
    planCode: "UNKNOWN",
    status: "ACTIVE",
    currentPeriodEnd: "2026-11-06T12:00:00.000Z",
  }, now), false);
});

test("TRIAL rights require a future trial end and pending/canceled rights are denied", () => {
  assert.equal(isEligibleSubscription({
    planCode: "START",
    status: "TRIAL",
    trialEndsAt: "2026-11-06T12:00:00.000Z",
  }, now), true);
  assert.equal(isEligibleSubscription({
    planCode: "START",
    status: "TRIAL",
    trialEndsAt: "2026-11-04T12:00:00.000Z",
  }, now), false);
  assert.equal(isEligibleSubscription({
    planCode: "PRO",
    status: "PENDING",
    currentPeriodEnd: "2026-12-05T12:00:00.000Z",
  }, now), false);
  assert.equal(isEligibleSubscription({
    planCode: "PRO",
    status: "CANCELED",
    currentPeriodEnd: "2026-12-05T12:00:00.000Z",
  }, now), false);
});

test("production runtime detection respects Vercel preview vs production", () => {
  const oldNode = process.env.NODE_ENV;
  const oldVercel = process.env.VERCEL_ENV;
  try {
    process.env.NODE_ENV = "production";
    process.env.VERCEL_ENV = "preview";
    assert.equal(isProductionRuntime(), false);
    process.env.VERCEL_ENV = "production";
    assert.equal(isProductionRuntime(), true);
  } finally {
    if (oldNode === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = oldNode;
    if (oldVercel === undefined) delete process.env.VERCEL_ENV;
    else process.env.VERCEL_ENV = oldVercel;
  }
});

test("production blocks MOCK and missing iClan production endpoints", () => {
  const keys = [
    "NODE_ENV", "VERCEL_ENV", "ICLAN_USERNAME", "ICLAN_PASSWORD",
    "ICLAN_API_URL", "ICLAN_TOKEN_PATH", "ICLAN_MAKE_PAYMENT_PATH", "ICLAN_VERIFY_PAYMENT_PATH",
  ];
  const original = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  try {
    process.env.NODE_ENV = "production";
    process.env.VERCEL_ENV = "production";
    process.env.ICLAN_USERNAME = "uat-user";
    process.env.ICLAN_PASSWORD = "not-a-real-secret";
    delete process.env.ICLAN_API_URL;
    delete process.env.ICLAN_TOKEN_PATH;
    delete process.env.ICLAN_MAKE_PAYMENT_PATH;
    delete process.env.ICLAN_VERIFY_PAYMENT_PATH;

    assert.throws(() => assertPaymentProviderReady("MOCK"), /MOCK_PROVIDER_DISABLED_IN_PRODUCTION/);
    assert.throws(() => assertPaymentProviderReady("ICLAN"), /ICLAN_API_URL_NOT_CONFIGURED/);

    process.env.ICLAN_API_URL = "https://test.api.eduklan.com";
    process.env.ICLAN_TOKEN_PATH = "/api/client/token";
    process.env.ICLAN_MAKE_PAYMENT_PATH = "/api/test/make_payment";
    process.env.ICLAN_VERIFY_PAYMENT_PATH = "/api/test/verify_payment";
    assert.throws(() => assertPaymentProviderReady("ICLAN"), /ICLAN_SANDBOX_ENDPOINT_BLOCKED_IN_PRODUCTION/);

    process.env.ICLAN_API_URL = "https://billing.example.invalid";
    process.env.ICLAN_TOKEN_PATH = "/oauth/token";
    process.env.ICLAN_MAKE_PAYMENT_PATH = "/payments";
    process.env.ICLAN_VERIFY_PAYMENT_PATH = "/payments/status";
    assert.doesNotThrow(() => assertPaymentProviderReady("ICLAN"));
  } finally {
    for (const key of keys) {
      if (original[key] === undefined) delete process.env[key];
      else process.env[key] = original[key];
    }
  }
});

test("preview can use the known sandbox defaults, but credentials remain required", () => {
  const keys = ["NODE_ENV", "VERCEL_ENV", "ICLAN_USERNAME", "ICLAN_PASSWORD"];
  const original = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  try {
    process.env.NODE_ENV = "production";
    process.env.VERCEL_ENV = "preview";
    process.env.ICLAN_USERNAME = "uat-user";
    process.env.ICLAN_PASSWORD = "not-a-real-secret";
    assert.doesNotThrow(() => assertPaymentProviderReady("ICLAN"));
    assert.doesNotThrow(() => assertPaymentProviderReady("MOCK"));
  } finally {
    for (const key of keys) {
      if (original[key] === undefined) delete process.env[key];
      else process.env[key] = original[key];
    }
  }
});

test("provider failures are classified conservatively", () => {
  assert.equal(isDefinitiveProviderFailure("ICLAN_API_ERROR_400"), true);
  assert.equal(isDefinitiveProviderFailure("ICLAN_TOKEN_ERROR_401"), true);
  assert.equal(isDefinitiveProviderFailure("PHONE_REQUIRED_FOR_ICLAN"), true);
  assert.equal(isDefinitiveProviderFailure("ICLAN_API_ERROR_500"), false);
  assert.equal(isDefinitiveProviderFailure("fetch failed"), false);
});


test("LOT-08/18 iClan webhook binds provider reference and delegates settlement without replay mutation", async () => {
  const { default: ts } = await import("typescript");
  const { readFileSync } = await import("node:fs");
  const { runInNewContext } = await import("node:vm");
  const { default: crypto } = await import("node:crypto");
  const source = readFileSync(new URL("../app/api/webhooks/iclan/route.ts", import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } });
  const module = { exports: {} };
  let payment = { id: "payment", userId: "user", provider: "ICLAN", externalId: "provider-reference", amount: 5000, currency: "XAF", status: "PENDING", subscriptionId: null };
  const events = new Map();
  const rpcCalls = [];
  const db = { from(name) {
    let filters = {}, pending = null, mode = "read";
    const chain = { select() { return chain; }, eq(key, value) { filters[key] = value; return chain; },
      maybeSingle() { return Promise.resolve({ data: name === "Payment" ? payment : events.get(filters.externalEventId) || null, error: null }); },
      insert(value) { mode = "insert"; pending = value; return chain; },
      single() { if (mode === "insert" && name === "PaymentWebhookEvent") events.set(pending.externalEventId, { ...pending }); return Promise.resolve({ data: pending, error: null }); },
      update(value) { mode = "update"; pending = value; return chain; },
      then(resolve, reject) { if (mode === "update") { assert.equal(name, "PaymentWebhookEvent", "settlement must not directly update payment or subscription"); for (const event of events.values()) if (event.id === filters.id) Object.assign(event, pending); } return Promise.resolve({ error: null }).then(resolve, reject); }
    }; return chain;
  }, async rpc(name, args) { assert.equal(name, "finalize_payment"); rpcCalls.push(args); payment = { ...payment, status: args.p_status }; return { error: null, data: { payment } }; }};
  runInNewContext(outputText, { module, exports: module.exports, Date, JSON, require(name) {
    if (name === "next/server") return { NextResponse: Response };
    if (name === "node:crypto") return crypto;
    if (name.endsWith("/server-auth")) return { adminClient: () => db };
    if (name.endsWith("/paymentProviders")) return { getProvider: () => ({ verifyWebhook: (_raw, signature) => signature === "synthetic-valid" }) };
    throw new Error("Unexpected import " + name);
  }});
  const base = { eventId: "evt1", paymentId: "payment", externalId: "provider-reference", status: "SUCCESSFUL", amount: 5000, currency: "XAF" };
  const send = (body, signature = "synthetic-valid") => module.exports.POST(new Request("https://jobly.test/api/webhooks/iclan", { method: "POST", headers: { "x-iclan-signature": signature }, body: JSON.stringify(body) }));
  assert.equal((await send(base, "bad")).status, 401);
  payment = { ...payment, subscriptionId: "legacy-subscription" };
  assert.equal((await send(base)).status, 409);
  assert.equal(rpcCalls.length, 0);
  assert.equal(events.size, 0);
  payment = { ...payment, subscriptionId: null };
  assert.equal((await send({ ...base, eventId: "wrong-ref", externalId: "foreign" })).status, 422);
  payment = { ...payment, provider: "SMS_MTN" };
  assert.equal((await send({ ...base, eventId: "wrong-provider" })).status, 422);
  assert.equal(rpcCalls.length, 0);
  payment = { ...payment, provider: "ICLAN" };
  assert.equal((await send(base)).status, 200);
  assert.equal(rpcCalls.length, 1);
  assert.equal(rpcCalls[0].p_user_id, "user");
  assert.equal(rpcCalls[0].p_amount, 5000);
  const duplicate = await send(base);
  assert.equal(duplicate.status, 200); assert.equal((await duplicate.json()).duplicate, true);
  assert.equal((await send({ ...base, amount: 5001 })).status, 409);
  assert.equal(rpcCalls.length, 1);
});


test("LOT-08 subscription checkout and alternate settlement routes enforce SMS-only", async () => {
  const { readFileSync } = await import("node:fs");
  const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
  const checkout = read("app/api/subscription/route.ts");
  assert.match(checkout, /if \(!isSmsProvider\).*SUBSCRIPTION_SMS_ONLY/);
  assert.doesNotMatch(checkout, /getProvider\(|createPayment\(|assertPaymentProviderReady\(/);
  assert.match(checkout, /getPaymentSmsCheckoutConfig/);
  assert.match(checkout, /entitlementGranted: false/);
  const payments = read("app/api/payments/route.ts");
  assert.match(payments, /SUBSCRIPTION_SMS_ONLY/);
  assert.doesNotMatch(payments, /getProvider\(|createPayment\(/);
  const verify = read("app/api/payments/[id]/verify/route.ts");
  assert.ok(verify.indexOf("LEGACY_SUBSCRIPTION_PAYMENT_REVIEW_REQUIRED") < verify.indexOf("getProvider(String(payment.provider))"));
  assert.match(verify, /finalize_payment_from_sms/);
  const reconcile = read("app/api/payments/[id]/reconcile/route.ts");
  assert.match(reconcile, /SUBSCRIPTION_MERCHANT_SMS_REQUIRED/);
});


test("LOT-08 subscription handler rejects external providers before any DB write or payment call", async () => {
  const { default: ts } = await import("typescript");
  const { readFileSync } = await import("node:fs");
  const { runInNewContext } = await import("node:vm");
  const source = readFileSync(new URL("../app/api/subscription/route.ts", import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const module = { exports: {} };
  let dbCalls = 0;
  runInNewContext(outputText, { module, exports: module.exports, require(name) {
    if (name === "next/server") return { NextResponse: Response };
    if (name.endsWith("/server-auth")) return {
      getAuthUser: async () => ({ id: "synthetic", phone: "237690000001" }),
      adminClient: () => { dbCalls++; throw new Error("DB access before provider validation"); },
    };
    if (name === "node:crypto" || name.endsWith("/billingCatalog") || name.endsWith("/idempotency") || name.endsWith("/entitlements") || name.endsWith("/paymentSms/config")) return {};
    throw new Error("Unexpected import " + name);
  }});
  for (const provider of ["ICLAN", "MOCK", "", "UNKNOWN"]) {
    const response = await module.exports.POST(new Request("https://jobly.test/api/subscription", { method: "POST",
      body: JSON.stringify({ plan: "START", interval: "MONTHLY", provider })
    }));
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error, "SUBSCRIPTION_SMS_ONLY");
  }
  assert.equal(dbCalls, 0);
});

test("LOT-08 administrative promo projections match lowercase PostgreSQL contract and preserve camelCase API", async () => {
  const { readFileSync } = await import("node:fs");
  const read = path => readFileSync(new URL("../"+path,import.meta.url),"utf8");
  const route=read("app/api/admin/promo-codes/route.ts");
  const ddl=read("supabase/migrations/20260917150000_promo_codes_pro_mode.sql");
  const migration=read("supabase/migrations/20261105163949_billing_atomic_promo_subscription_upgrade_20261105.sql");
  for(const field of ["sponsorName","sponsorType","planCode","maxRedemptions","redemptionsCount","validFrom","expiresAt","durationDays","createdAt","updatedAt"]){
    assert.ok(route.includes(field+":"+field.toLowerCase()),field);
    assert.match(ddl,new RegExp("\\b"+field+"\\b","i"));
  }
  assert.match(migration,/v_promo\.maxredemptions/);
  assert.match(route,/codehash: promoCodeHash\(code\)/);
  assert.match(route,/createdby: user\.id/);
  assert.match(route,/\.order\("createdat"/);
  assert.match(route,/identity\?\.active/);
});
