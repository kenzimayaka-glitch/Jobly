// Real checkout, SMS, verification and history routes + Supabase SDK + PostgREST.
// Only test identities, rate limits, the AI engine and operator messages are fixtures.
import assert from "node:assert/strict";
import { before, test } from "node:test";
import { createHash, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { compileFunction } from "node:vm";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { setTimeout as pause } from "node:timers/promises";
import ts from "typescript";
import { createClient } from "@supabase/supabase-js";

const require = createRequire(import.meta.url);
const next = require("next/server");
const root = process.cwd();
const users = new Map();
const devices = new Map();
const merchant = "237000000002";
const payer = "000000001";
let reviews = 0;
let confidence = 0.99;
let intercept;

// The SDK addresses only the private PostgREST container. A one-shot barrier
// lets the second ingestion finish at an exact point of the first request.
async function localRest(input, init) {
  const req = new Request(input, init);
  const url = new URL(req.url);
  assert.equal(url.origin, "http://gateway.invalid");
  assert.ok(url.pathname.startsWith("/rest/v1/"));
  const path = url.pathname.slice("/rest/v1".length);
  if (intercept && path === intercept.path && req.method === intercept.method) {
    const action = intercept.action;
    intercept = undefined;
    const response = await action();
    if (response) return response;
  }
  const headers = new Headers(req.headers);
  headers.delete("authorization");
  headers.delete("apikey");
  return fetch("http://rest:3000" + path + url.search, {
    method: req.method, headers, body: req.body ? await req.arrayBuffer() : undefined,
    redirect: "error", signal: AbortSignal.timeout(10000),
  });
}
const db = createClient("http://gateway.invalid", "fixture", {
  global: { fetch: localRest },
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});
async function query(promise) {
  const { data, error } = await promise;
  if (error) throw new Error("Isolated SQL query failed " + error.code);
  return data;
}

const adapters = new Map([
  [resolve("lib/server-auth.ts"), {
    adminClient: () => db,
    getAuthUser: async req => users.get(req.headers.get("x-ci-identity")) ?? null,
    ensureUser: async (_, auth) => auth,
    resolveBillingProductType: async (_, user, id, requested) => {
      assert.equal(id, user.id);
      assert.equal(requested, user.role);
      return user.role;
    },
  }],
  [resolve("lib/server-security.ts"), { enforceApiRateLimit: async () => null }],
  [resolve("lib/paymentProviders.ts"), { getProvider: () => { throw Error("External provider forbidden"); } }],
  [resolve("lib/ai/orchestrator.ts"), {
    runAiOrchestrator: async (kind, input) => {
      assert.equal(kind, "PAYMENT_SMS_INTELLIGENCE");
      assert.equal(input.task, "CLASSIFY_OPERATOR_SMS");
      reviews++;
      return { provider: "fixture", model: "fixture", output: {
        messageKind: "MERCHANT_CREDIT", status: "SUCCESSFUL", direction: "INBOUND",
        confidence, suspiciousSignals: [],
      } };
    },
  }],
]);

function moduleFor(name, parent = root) {
  if (name === "next/server") return next;
  if (name === "node:crypto") return require(name);
  const path = resolve(parent, name.replace(/\.ts$/, "") + ".ts");
  if (adapters.has(path)) return adapters.get(path);
  assert.ok(path.startsWith(root + "/lib/") || path.startsWith(root + "/app/api/"));
  const output = ts.transpileModule(readFileSync(path, "utf8"), {
    fileName: path, compilerOptions: {
      module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true,
    },
  });
  const exported = {};
  adapters.set(path, exported);
  compileFunction(output.outputText, ["exports", "require", "process", "fetch"], { filename: path })(
    exported, id => moduleFor(id, dirname(path)), { env: { NODE_ENV: "production" } },
    () => { throw Error("External fetch forbidden"); },
  );
  return exported;
}

before(async () => {
  for (let attempt = 0; attempt < 60; attempt++) {
    const probe = await db.from("Payment").select("id").limit(1);
    if (!probe.error) break;
    if (attempt === 59) throw Error("PostgREST not ready");
    await pause(500);
  }
  for (const provider of ["SMS_MTN", "SMS_ORANGE"]) {
    const device = { id: randomUUID(), sender: "CI-" + provider, token: randomUUID() };
    devices.set(provider, device);
    await query(db.from("PaymentSmsProviderConfig").insert({
      provider, merchantAccount: merchant, merchantCode: "TEST", updatedByUserId: "fixture",
    }));
    await query(db.from("PaymentSmsDevice").insert({
      id: device.id, label: "ci", provider, merchantAccount: merchant, senderIds: [device.sender],
      tokenHash: createHash("sha256").update(device.token).digest("hex"), createdByUserId: "fixture",
    }));
  }
});

async function call(route, { body, headers = {}, user, id, status = 200 } = {}) {
  const method = body === undefined ? "GET" : "POST";
  const path = route.replace("[id]", id || "");
  const req = new next.NextRequest("https://ci.invalid/api/" + path +
    (user && route === "subscription" ? "?productType=" + user.role : ""), {
    method, body: JSON.stringify(body),
    headers: {
      "content-type": "application/json", ...headers,
      ...(user ? { "x-ci-identity": user.id } : {}),
    },
  });
  const handler = moduleFor("app/api/" + route + "/route.ts")[method];
  const response = await handler(req, { params: Promise.resolve({ id }) });
  const data = await response.json();
  const label = /^[A-Z_]{1,64}$/.test(data.error || "") ? data.error : "no error code";
  assert.equal(response.status, status, method + " " + route + " returned " + response.status + " (" + label + ")");
  return data;
}

function ingest(device, smsBody, status = 200, token = device.token) {
  return call("payments/sms/ingest", {
    body: { senderId: device.sender, smsBody }, status,
    headers: { "x-jobly-sms-device": device.id, authorization: "Bearer " + token },
  });
}
function merchantMessage(provider, amount, reference, omitPayer) {
  if (provider === "SMS_MTN") {
    return "Vous avez recu " + amount + " XAF de TEST (237" + payer +
      ") sur votre compte mobile money. Financial Transaction Id: " + reference + ".";
  }
  return "Paiement de BOUTIQUE TEST reussi par " + (omitPayer ? "" : payer + " ") +
    "CLIENT. ID transaction:" + reference + ", Montant:" + amount + " FCFA.";
}

const scenarios = [
  ["SMS_MTN", "TALENT", "98111111111", "late candidate query"],
  ["SMS_ORANGE", "RECRUITER", "MP260101.0001.TEST1", "parallel finalization"],
  ["SMS_MTN", "RECRUITER", "98111111112", "transient database error"],
  ["SMS_ORANGE", "TALENT", "MP260101.0002.TEST2", "missing payer then customer reference"],
];
for (const [provider, role, reference, mode] of scenarios) {
  test([provider, role, mode].join(" • "), { timeout: 60000 }, async () => {
    const device = devices.get(provider);
    const user = { id: randomUUID(), role };
    users.set(user.id, user);
    await query(db.from("User").insert(user));
    const checkout = {
      user, body: { plan: "PREMIUM", interval: "MONTHLY", provider, productType: role, phone: payer },
      headers: { "idempotency-key": randomUUID() }, status: 201,
    };
    const order = await call("subscription", checkout);
    const { id, amount } = order.payment;
    assert.equal(order.entitlementGranted, false);
    assert.equal(order.payment.status, "PENDING");
    assert.equal(order.payment.currency, "XAF");
    assert.equal(order.checkout.paymentReference, id);
    assert.equal(order.checkout.ussdCode, (provider === "SMS_MTN" ? "*126*16*" : "#150*47*") + "TEST*" + amount + "#");
    assert.equal((await call("subscription", checkout)).payment.id, id);
    const plan = async () => (await call("subscription", { user })).entitlements.plan;
    const verify = (body = {}, status = 200) => call("payments/[id]/verify", { user, id, body, status });
    assert.equal(await plan(), "FREE");
    assert.equal((await verify()).matched, false);

    const noPayer = mode.startsWith("missing payer");
    const message = merchantMessage(provider, amount, reference, noPayer);
    if (mode === "late candidate query") {
      const invalid = await ingest(device, message, 401, "unpaired");
      assert.equal(invalid.error, "DEVICE_NOT_AUTHORIZED");
      confidence = 0.4;
      const rejected = await ingest(device, merchantMessage(provider, amount, "98111111115", false));
      confidence = 0.99;
      assert.equal(rejected.processingStatus, "REJECTED");
      assert.equal(rejected.entitlementChanged, false);
      const different = await ingest(device, merchantMessage(provider, amount + 1, "98111111116", false));
      assert.equal(different.processingStatus, "UNMATCHED");
      assert.equal(different.entitlementChanged, false);
      assert.equal(await plan(), "FREE");
    }
    const beforeReviews = reviews;
    let winner;
    const replay = async () => { winner = await ingest(device, message); };
    if (mode === "late candidate query") {
      intercept = { path: "/Payment", method: "GET", action: replay };
    } else if (mode === "parallel finalization") {
      intercept = { path: "/rpc/finalize_payment_from_sms", method: "POST", action: replay };
    } else if (mode === "transient database error") {
      intercept = { path: "/rpc/finalize_payment_from_sms", method: "POST", action: () =>
        Response.json({ code: "40001", message: "Serialization failure" }, { status: 400 }) };
      const failed = await ingest(device, message, 503);
      assert.equal(failed.error, "SMS_FINALIZATION_RETRY");
      assert.equal(await plan(), "FREE");
      const saved = await query(db.from("PaymentSmsReceipt").select("processingStatus").eq("transactionId", reference).single());
      assert.equal(saved.processingStatus, "RECEIVED");
    }

    const result = await ingest(device, message);
    assert.equal(intercept, undefined);
    if (noPayer) {
      assert.equal(result.processingStatus, "UNMATCHED");
      assert.equal(result.entitlementChanged, false);
      assert.equal(await plan(), "FREE");
      const proof = await verify({ transactionId: reference.toLowerCase() });
      assert.equal(proof.matched, true);
      assert.equal(proof.payment.id, id);
    } else {
      assert.equal(result.processingStatus, "MATCHED");
      if (winner) {
        assert.equal(winner.processingStatus, "MATCHED");
        assert.equal(winner.entitlementChanged, true);
        assert.equal(winner.receiptId, result.receiptId);
        assert.equal(result.entitlementChanged, false);
        if (mode === "late candidate query") assert.equal(result.duplicate, true);
        else assert.equal(result.idempotent, true);
      } else {
        assert.equal(result.entitlementChanged, true);
      }
    }
    const duplicate = await ingest(device, message);
    assert.equal(duplicate.processingStatus, "MATCHED");
    assert.equal(duplicate.duplicate, true);
    assert.equal(duplicate.entitlementChanged, false);
    assert.equal(reviews, beforeReviews + 1);
    assert.equal(await plan(), "PREMIUM");
    const proof = await verify();
    assert.equal(proof.payment.id, id);
    assert.equal(proof.payment.status, "SUCCESSFUL");
    assert.equal(proof.idempotent, true);
    const receipt = await query(db.from("PaymentSmsReceipt").select("*").eq("id", result.receiptId).single());
    assert.equal(receipt.processingStatus, "MATCHED");
    assert.equal(receipt.matchedPaymentId, id);
    assert.equal(receipt.transactionId, reference);
    assert.ok(!JSON.stringify(receipt).includes(message));
    const history = await call("payments", { user });
    assert.equal(history.total, 1);
    assert.equal(history.payments[0].id, id);
    assert.equal(history.payments[0].status, "SUCCESSFUL");
    assert.ok(history.payments[0].paidAt);
    const refund = () => query(db.rpc("jobly_record_refund", { p_payment_id: id }));
    assert.equal((await refund()).idempotent, false);
    assert.equal((await refund()).idempotent, true);
    assert.equal((await ingest(device, message)).entitlementChanged, false);
    assert.equal((await verify({}, 409)).error, "PAYMENT_NOT_OPEN");
    assert.equal((await call("payments", { user })).payments[0].status, "REFUNDED");
    assert.equal(await plan(), "FREE");
  });
}
