import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { adminClient } from "../../../../lib/server-auth";
import { getProvider } from "../../../../lib/paymentProviders";

const allowed = new Set(["CREATED", "PENDING", "SUCCESSFUL", "FAILED", "REFUNDED"]);
const transitions: Record<string, Set<string>> = {
  CREATED: new Set(["PENDING", "SUCCESSFUL", "FAILED"]),
  PENDING: new Set(["SUCCESSFUL", "FAILED"]),
  SUCCESSFUL: new Set(["REFUNDED"]),
  FAILED: new Set([]),
  REFUNDED: new Set([]),
};

export async function POST(request: NextRequest) {
  try {
    const raw = await request.text();
    const signature = request.headers.get("x-iclan-signature");
    const timestamp = request.headers.get("x-iclan-timestamp");
    if (!getProvider("ICLAN").verifyWebhook(raw, signature, timestamp)) {
      return NextResponse.json({ error: "WEBHOOK_SIGNATURE_INVALID", message: "Signature webhook invalide." }, { status: 401 });
    }
    let body: any;
    try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: "WEBHOOK_INVALID_PAYLOAD", message: "Payload JSON invalide." }, { status: 400 }); }
    const eventId = String(body.eventId || body.id || "");
    const paymentId = String(body.paymentId || "");
    const externalId = String(body.externalId || "");
    const status = String(body.status || "").toUpperCase();
    const amount = Number(body.amount);
    const currency = String(body.currency || "").toUpperCase();
    if (!eventId || !paymentId || !externalId || !allowed.has(status) || !Number.isInteger(amount) || amount <= 0 || currency !== "XAF") {
      return NextResponse.json({ error: "WEBHOOK_INVALID_PAYLOAD", message: "eventId, paymentId, statut, montant entier et XAF sont requis." }, { status: 400 });
    }

    const sb = adminClient();
    const { data: subscriptionGuard, error: guardError } = await sb.from("Payment").select("subscriptionId").eq("id", paymentId).maybeSingle();
    if (guardError) throw new Error(guardError.message);
    if (subscriptionGuard?.subscriptionId) return NextResponse.json({ error: "SUBSCRIPTION_SMS_ONLY", message: "Les abonnements ne sont plus traités par iClan." }, { status: 409 });
    const { data: existing, error: existingError } = await sb.from("PaymentWebhookEvent").select("id,status,payloadHash").eq("provider", "ICLAN").eq("externalEventId", eventId).maybeSingle();
    const hash = crypto.createHash("sha256").update(raw).digest("hex");
    if (existingError) throw new Error(existingError.message);
    if (existing && existing.payloadHash !== hash) return NextResponse.json({ error: "WEBHOOK_INVALID_PAYLOAD", message: "Même eventId avec un payload différent." }, { status: 409 });
    if (existing?.status === "PROCESSED") return NextResponse.json({ ok: true, duplicate: true });
    let eventIdInternal = existing?.id;
    if (!existing) {
      const { data: event, error } = await sb.from("PaymentWebhookEvent").insert({ id: crypto.randomUUID(), provider: "ICLAN", externalEventId: eventId, eventType: String(body.type || "payment.updated"), payloadHash: hash, payload: body, receivedAt: new Date().toISOString(), status: "PROCESSING" }).select("id").single();
      if (error) throw new Error(error.message);
      eventIdInternal = event.id;
    } else {
      await sb.from("PaymentWebhookEvent").update({ status: "PROCESSING", error: null, payload: body, payloadHash: hash }).eq("id", existing.id);
    }

    const { data: payment, error: paymentError } = await sb.from("Payment").select("*").eq("id", paymentId).maybeSingle();
    if (paymentError) throw new Error(paymentError.message);
    if (!payment) throw new Error("PAYMENT_NOT_FOUND");
    if (payment.provider !== "ICLAN" || !payment.externalId || payment.externalId !== externalId || Number(payment.amount) !== amount || payment.currency !== currency) throw new Error("PAYMENT_VERIFICATION_FAILED");
    if (payment.status !== status && !transitions[payment.status]?.has(status)) throw new Error("INVALID_PAYMENT_TRANSITION");

    const now = new Date();
    // The same atomic, idempotent finalizer as the authenticated verification path.
    // CREATED is a notification, not a settlement. Refund remains the existing
    // separate transition and must be reconciled if an intermediate write fails.
    if (status === "PENDING" || status === "SUCCESSFUL" || status === "FAILED") {
      const { error: finalizeError } = await sb.rpc("finalize_payment", {
        p_payment_id: String(payment.id), p_user_id: String(payment.userId),
        p_status: status, p_amount: amount, p_now: now.toISOString(),
        p_failure_reason: status === "FAILED" ? "Provider returned FAILED" : null,
      });
      if (finalizeError) throw new Error(finalizeError.message);
    } else if (status === "REFUNDED") {
      if (payment.status !== "REFUNDED") {
        const { error: updateError } = await sb.from("Payment").update({
          status: "REFUNDED", refundedAt: now.toISOString(), updatedAt: now.toISOString(),
        }).eq("id", payment.id).eq("status", "SUCCESSFUL");
        if (updateError) throw new Error(updateError.message);
      }
      if (payment.subscriptionId) {
        const { error: cancelError } = await sb.from("Subscription").update({
          status: "CANCELED", canceledAt: payment.refundedAt || now.toISOString(), updatedAt: now.toISOString(),
        }).eq("id", payment.subscriptionId).eq("userId", payment.userId).in("status", ["ACTIVE", "PENDING", "TRIAL"]);
        if (cancelError) throw new Error(cancelError.message);
      }
    }

    if (eventIdInternal) {
      const { error: markError } = await sb.from("PaymentWebhookEvent").update({ status: "PROCESSED", processedAt: now.toISOString(), error: null }).eq("id", eventIdInternal);
      if (markError) throw new Error(markError.message);
    }
    return NextResponse.json({ ok: true, processed: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "WEBHOOK_PROCESSING_FAILED";
    return NextResponse.json({ error: message, message: "Webhook reçu mais non traité. Une nouvelle tentative reste possible." }, { status: 422 });
  }
}
