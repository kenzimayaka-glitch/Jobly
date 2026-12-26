import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { adminClient, ensureUser, getAuthUser, resolveBillingProductType } from "../../../lib/server-auth";
import {
  getEntitlements,
  getPlan,
  getPrice,
  getRecruiterEntitlements,
  getRecruiterPlan,
  getRecruiterPrice,
  type BillingInterval,
  type PlanCode,
} from "../../../lib/billingCatalog";
import { getIdempotentResult, saveIdempotentResult } from "../../../lib/idempotency";
import { resolveActiveEntitlements } from "../../../lib/entitlements";
import { buildPaymentSmsUssd, getPaymentSmsCheckoutConfig, normalizeMobileMoneyPhone, type PaymentSmsCheckoutConfig } from "../../../lib/paymentSms/config";
import type { PaymentSmsProvider } from "../../../lib/paymentSms/parser";

const PAID_PLANS = new Set<PlanCode>(["START", "PREMIUM", "PRO"]);
type ProductType = "TALENT" | "RECRUITER";

// The merchant SMS worker only considers payments created in the last 24 hours.
// Preserve tracking for older orders, but do not give out instructions to pay again.
function withinSmsPaymentWindow(createdAt: unknown): boolean {
  if (typeof createdAt !== "string") return false;
  const age = Date.now() - Date.parse(createdAt);
  return Number.isFinite(age) && age >= 0 && age < 24 * 60 * 60 * 1000;
}

function jsonError(message: string, status: number, code = message) {
  return NextResponse.json({ error: code, message }, { status });
}

function productPlan(productType: ProductType, code: string) {
  return productType === "RECRUITER" ? getRecruiterPlan(code) : getPlan(code);
}

function productPrice(productType: ProductType, code: PlanCode, interval: BillingInterval): number {
  return productType === "RECRUITER" ? getRecruiterPrice(code, interval) : getPrice(code, interval);
}

function productEntitlements(productType: ProductType, code: PlanCode) {
  return productType === "RECRUITER" ? getRecruiterEntitlements(code) : getEntitlements(code);
}

export async function GET(request: NextRequest) {
  try {
    const auth = await getAuthUser(request);
    if (!auth) return jsonError("Session requise.", 401, "UNAUTHENTICATED");

    const supabase = adminClient();
    const user = await ensureUser(supabase, auth);
    let productType: ProductType;
    try {
      productType = await resolveBillingProductType(
        supabase,
        user,
        auth.id,
        request.nextUrl.searchParams.get("productType"),
      );
    } catch (productError) {
      const message = productError instanceof Error ? productError.message : "INVALID_PRODUCT_TYPE";
      if (message === "RECRUITER_PROFILE_REQUIRED") return jsonError("Un profil recruteur doit être créé avant de consulter cet abonnement.", 403, message);
      if (message === "INVALID_PRODUCT_TYPE") return jsonError("Profil de facturation invalide.", 400, message);
      throw productError;
    }

    const [resolved, latestResult, providerConfigs] = await Promise.all([
      resolveActiveEntitlements(supabase, user.id, productType),
      supabase
        .from("Subscription")
        .select("*")
        .eq("userId", user.id)
        .eq("productType", productType)
        .order("createdAt", { ascending: false })
        .limit(1)
        .maybeSingle(),
      // Publish only usable operator IDs. Credentials and diagnostic reasons stay private.
      Promise.all((["SMS_MTN", "SMS_ORANGE"] as const).map(async provider => {
        try {
          return await getPaymentSmsCheckoutConfig(supabase, provider);
        } catch {
          return null;
        }
      })),
    ]);
    if (latestResult.error) throw new Error(latestResult.error.message);

    const latestSubscription = latestResult.data;
    const effectivePlan = productPlan(productType, resolved.planCode) || productPlan(productType, "FREE")!;
    const displayStatus = latestSubscription?.status === "PENDING"
      ? "PENDING"
      : resolved.source === "PROMO"
        ? "PROMO"
        : resolved.subscription?.status || "FREE";
    const paymentResult = latestSubscription?.status === "PENDING"
      ? await supabase
          .from("Payment")
          .select("id,subscriptionId,status,amount,currency,provider,createdAt,payerPhone,reportedTransactionId,smsMerchantAccount")
          .eq("subscriptionId", latestSubscription.id)
          .eq("userId", user.id)
          .in("status", ["CREATED", "PENDING"])
          .order("createdAt", { ascending: false })
          .limit(1)
          .maybeSingle()
      : { data: null, error: null };
    if (paymentResult.error) throw new Error(paymentResult.error.message);

    let checkout = null;
    const existingPayment = paymentResult.data as any;
    if (existingPayment?.provider === "SMS_MTN" || existingPayment?.provider === "SMS_ORANGE") {
      try {
        const { data: orderConfig, error: orderConfigError } = await supabase
          .from("PaymentSmsOrderConfig")
          .select("merchantCode")
          .eq("paymentId", existingPayment.id)
          .maybeSingle();
        if (orderConfigError) throw new Error("PAYMENT_SMS_ORDER_CONFIG_READ_FAILED");
        const active = providerConfigs.find(item => item?.provider === existingPayment.provider);
        // A saved order remains traceable after revocation, but must not invite another payment.
        if (!withinSmsPaymentWindow(existingPayment.createdAt) || !active || active.merchantAccount !== existingPayment.smsMerchantAccount ||
            active.merchantCode !== orderConfig?.merchantCode) throw new Error("PAYMENT_SMS_CONFIG_CHANGED");
        const config = buildPaymentSmsUssd(active.provider, Number(existingPayment.amount), active);
        checkout = { provider: config.provider, providerLabel: config.providerLabel, merchantAccount: config.merchantAccount, paymentCode: config.paymentCode, ussdCode: config.ussdCode, amount: existingPayment.amount, currency: existingPayment.currency, paymentReference: existingPayment.id, payerPhone: existingPayment.payerPhone, reportedTransactionId: existingPayment.reportedTransactionId };
      } catch { /* Never invent a payment code when configuration is missing. */ }
    }

    return NextResponse.json({
      subscription: {
        id: latestSubscription?.id || null,
        plan: resolved.planCode,
        planCode: latestSubscription?.planCode || resolved.planCode,
        requestedPlan: latestSubscription?.status === "PENDING" ? latestSubscription.planCode : null,
        status: displayStatus,
        productType,
        currentPeriodEnd: resolved.subscription
          ? (resolved.subscription.status === "TRIAL" ? resolved.subscription.trialEndsAt : resolved.subscription.currentPeriodEnd)
          : resolved.promo?.endsat || null,
      },
      paymentProviders: providerConfigs.flatMap(item => item ? [item.provider] : []),
      payment: paymentResult.data || null,
      checkout,
      entitlements: productEntitlements(productType, resolved.planCode),
      options: Array.from(PAID_PLANS).filter(code=>productPlan(productType,code)).map(code=>({
        code, monthly:productPrice(productType,code,"MONTHLY"), annual:productPrice(productType,code,"ANNUAL"), currency:"XAF"
      })),
      prices: {
        monthly: effectivePlan.monthlyPriceXaf,
        annual: effectivePlan.annualPriceXaf,
        currency: "XAF",
      },
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Abonnement indisponible.", 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getAuthUser(request);
    if (!auth) return jsonError("Session requise.", 401, "UNAUTHENTICATED");

    const body = await request.json();
    const planCode = String(body.plan || "").toUpperCase() as PlanCode;
    const interval = String(body.interval || "").toUpperCase() as BillingInterval;
    const providerName = String(body.provider || "").toUpperCase();
    const isSmsProvider = providerName === "SMS_MTN" || providerName === "SMS_ORANGE";
    let smsCheckout: PaymentSmsCheckoutConfig | null = null;
    let normalizedPayerPhone: string | null = null;

    if (!PAID_PLANS.has(planCode)) return jsonError("Plan payant invalide.", 400, "INVALID_PLAN");
    if (interval !== "MONTHLY" && interval !== "ANNUAL") return jsonError("Intervalle invalide.", 400, "INVALID_INTERVAL");
    if (!isSmsProvider) return jsonError("Les abonnements Jobly se règlent uniquement par Mobile Money et rapprochement SMS marchand.", 400, "SUBSCRIPTION_SMS_ONLY");
    const supabase = adminClient();
    if (isSmsProvider) {
      normalizedPayerPhone = normalizeMobileMoneyPhone(body.phone || auth.phone);
      if (!normalizedPayerPhone) return jsonError("Saisissez un numéro Mobile Money valide.", 400, "INVALID_PAYER_PHONE");
      try { smsCheckout = await getPaymentSmsCheckoutConfig(supabase, providerName as PaymentSmsProvider); }
      catch (configError) {
        const code = configError instanceof Error ? configError.message : "PAYMENT_SMS_NOT_CONFIGURED";
        return jsonError("Le paiement Mobile Money n'est pas encore configuré pour cet opérateur.", 503, code);
      }
    }

    const user = await ensureUser(supabase, auth);
    let productType: ProductType;
    try {
      productType = await resolveBillingProductType(supabase, user, auth.id, body.productType);
    } catch (productError) {
      const message = productError instanceof Error ? productError.message : "INVALID_PRODUCT_TYPE";
      if (message === "RECRUITER_PROFILE_REQUIRED") return jsonError("Un profil recruteur doit être créé avant de souscrire à ses offres.", 403, message);
      if (message === "INVALID_PRODUCT_TYPE") return jsonError("Profil de facturation invalide.", 400, message);
      throw productError;
    }
    const plan = productPlan(productType, planCode);
    if (!plan) return jsonError("Plan indisponible pour ce profil.", 400, "INVALID_PRODUCT_PLAN");

    const idempotency = await getIdempotentResult(request, "/api/subscription", user.id, body);
    if ("error" in idempotency) {
      return jsonError(
        "Clé d'idempotence manquante ou réutilisée avec un payload différent.",
        "conflict" in idempotency && idempotency.conflict ? 409 : 400,
        idempotency.error,
      );
    }
    if (idempotency.existing) {
      // The key identifies the order, not a permanent invitation to pay.
      // Recheck its owner, subscription, immutable SMS snapshot and payment.
      const previous = idempotency.existing.response;
      const paymentId = previous?.payment?.id;
      const subscriptionId = previous?.subscription?.id;
      const stale = () => jsonError(
        "Cette commande a changé. Ne payez pas à nouveau. Rechargez votre abonnement.",
        409, "PAYMENT_STATE_CHANGED",
      );
      if (!smsCheckout || !paymentId || !subscriptionId || !previous?.checkout ||
          previous.checkout.paymentReference !== paymentId || previous.payment.subscriptionId !== subscriptionId ||
          previous.subscription.productType !== productType || previous.subscription.requestedPlan !== planCode ||
          previous.payment.userId !== user.id || previous.payment.amount !== previous.checkout.amount ||
          previous.payment.payerPhone !== normalizedPayerPhone || previous.checkout.payerPhone !== normalizedPayerPhone)
        return stale();

      const [subscriptionResult, configResult] = await Promise.all([
        supabase.from("Subscription").select("id")
          .eq("id", subscriptionId).eq("userId", user.id).eq("productType", productType)
          .eq("status", "PENDING").eq("planCode", planCode).eq("billingInterval", interval)
          .eq("provider", providerName).eq("priceAmount", previous.payment.amount).eq("priceCurrency", "XAF")
          .maybeSingle(),
        supabase.from("PaymentSmsOrderConfig").select("merchantCode").eq("paymentId", paymentId).maybeSingle(),
      ]);
      if (subscriptionResult.error || configResult.error)
        return jsonError("Vérification de la commande indisponible.", 503, "PAYMENT_STATE_UNAVAILABLE");
      if (!subscriptionResult.data) return stale();

      const current = buildPaymentSmsUssd(smsCheckout.provider, Number(previous.checkout.amount), smsCheckout);
      if (configResult.data?.merchantCode !== smsCheckout.merchantCode ||
          previous.checkout.provider !== current.provider || previous.checkout.paymentCode !== current.paymentCode ||
          previous.checkout.ussdCode !== current.ussdCode || previous.checkout.merchantAccount !== current.merchantAccount)
        return jsonError("Coordonnées de paiement modifiées. Actualisez votre commande.", 409, "PAYMENT_SMS_CONFIG_CHANGED");

      // Read the payment last so settlement during configuration lookup also closes the replay.
      const paymentResult = await supabase.from("Payment").select("id,createdAt")
        .eq("id", paymentId).eq("userId", user.id).eq("subscriptionId", subscriptionId)
        .eq("idempotencyKey", idempotency.existing.key).eq("provider", providerName)
        .eq("amount", previous.payment.amount).eq("currency", "XAF").eq("payerPhone", normalizedPayerPhone)
        .eq("smsMerchantAccount", current.merchantAccount).eq("status", "PENDING").maybeSingle();
      if (paymentResult.error)
        return jsonError("Vérification du paiement indisponible.", 503, "PAYMENT_STATE_UNAVAILABLE");
      if (!paymentResult.data || !withinSmsPaymentWindow(paymentResult.data.createdAt)) return stale();
      return NextResponse.json(previous, {
        status: idempotency.existing.statusCode, headers: { "Cache-Control": "private, no-store" },
      });
    }

    if (body.quotedXaf !== undefined && body.quotedXaf !== productPrice(productType,planCode,interval))
      return jsonError("Le tarif a changé. Actualisez votre choix.",409,"PRICE_CHANGED");
    const now = new Date().toISOString();
    const expiryUpdates = await Promise.all([
      supabase.from("Subscription").update({ status: "EXPIRED", updatedAt: now })
        .eq("userId", user.id).eq("productType", productType).eq("status", "ACTIVE").lte("currentPeriodEnd", now),
      supabase.from("Subscription").update({ status: "EXPIRED", updatedAt: now })
        .eq("userId", user.id).eq("productType", productType).eq("status", "ACTIVE").is("currentPeriodEnd", null),
      supabase.from("Subscription").update({ status: "EXPIRED", updatedAt: now })
        .eq("userId", user.id).eq("productType", productType).eq("status", "TRIAL").lte("trialEndsAt", now),
      supabase.from("Subscription").update({ status: "EXPIRED", updatedAt: now })
        .eq("userId", user.id).eq("productType", productType).eq("status", "TRIAL").is("trialEndsAt", null),
    ]);
    const expiryError = expiryUpdates.find((result: any) => result.error)?.error;
    if (expiryError) throw new Error("Could not expire the previous subscription: " + expiryError.message);

    const currentEntitlements = await resolveActiveEntitlements(supabase, user.id, productType);
    const amount = productPrice(productType, planCode, interval);
    const subscriptionId = crypto.randomUUID();
    const paymentId = crypto.randomUUID();

    const { data: subscription, error: subscriptionError } = await supabase
      .from("Subscription")
      .insert({
        id: subscriptionId,
        userId: user.id,
        planCode,
        status: "PENDING",
        billingInterval: interval,
        priceAmount: amount,
        priceCurrency: "XAF",
        provider: providerName,
        productType,
        createdAt: now,
        updatedAt: now,
      })
      .select("*")
      .single();
    if (subscriptionError) {
      if (subscriptionError.code === "23505") {
        return jsonError("Un abonnement ou paiement est déjà en attente pour ce profil.", 409, "SUBSCRIPTION_ALREADY_PENDING");
      }
      throw new Error(subscriptionError.message);
    }

    const { error: paymentError } = await supabase.from("Payment").insert({
      id: paymentId,
      userId: user.id,
      subscriptionId,
      provider: providerName,
      externalId: paymentId,
      amount,
      currency: "XAF",
      status: "PENDING",
      payerPhone: normalizedPayerPhone,
      smsMerchantAccount: smsCheckout?.merchantAccount || null,
      idempotencyKey: idempotency.key,
      createdAt: now,
      updatedAt: now,
    });
    if (paymentError) {
      await supabase.from("Subscription").update({ status: "EXPIRED", updatedAt: new Date().toISOString() }).eq("id", subscriptionId).eq("status", "PENDING");
      throw new Error(paymentError.message);
    }

    if (isSmsProvider && smsCheckout) {
      const { error: orderConfigError } = await supabase.from("PaymentSmsOrderConfig").insert({
        paymentId,
        merchantCode: smsCheckout.merchantCode,
      });
      if (orderConfigError) {
        const failedAt = new Date().toISOString();
        await Promise.all([
          supabase.from("Payment").update({ status: "FAILED", failureReason: "SMS_CONFIG_SNAPSHOT_FAILED", updatedAt: failedAt }).eq("id", paymentId),
          supabase.from("Subscription").update({ status: "EXPIRED", updatedAt: failedAt }).eq("id", subscriptionId).eq("status", "PENDING"),
        ]);
        throw new Error("PAYMENT_SMS_ORDER_CONFIG_SAVE_FAILED");
      }
    }

    if (isSmsProvider && smsCheckout) {
      const operatorCode = buildPaymentSmsUssd(providerName as PaymentSmsProvider, amount, smsCheckout!);
      const response = {
        subscription: { id: subscription.id, plan: currentEntitlements.planCode, planCode: subscription.planCode, requestedPlan: subscription.planCode, status: "PENDING", productType, currentPeriodEnd: currentEntitlements.subscription?.currentPeriodEnd || currentEntitlements.promo?.endsat || null },
        payment: { id: paymentId, userId: user.id, subscriptionId, provider: providerName, amount, currency: "XAF", status: "PENDING", payerPhone: normalizedPayerPhone, createdAt: now },
        provider: providerName,
        checkout: { provider: operatorCode.provider, providerLabel: operatorCode.providerLabel, merchantAccount: operatorCode.merchantAccount, paymentCode: operatorCode.paymentCode, ussdCode: operatorCode.ussdCode, amount, currency: "XAF", paymentReference: paymentId, payerPhone: normalizedPayerPhone },
        instructions: "Composez le code affiché, payez le montant exact sur votre téléphone, puis attendez la confirmation SMS marchande. La référence reçue par SMS peut être indiquée si nécessaire ; elle ne suffit pas à activer le service.",
        entitlementGranted: false,
      };
      await saveIdempotentResult(user.id, "/api/subscription", idempotency.key, idempotency.hash, 201, response);
      return NextResponse.json(response, { status: 201, headers: { "Cache-Control": "private, no-store" } });
    }

    throw new Error("PAYMENT_SMS_NOT_CONFIGURED");
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Création d'abonnement impossible.", 500);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await getAuthUser(request);
    if (!auth) return jsonError("Session requise.", 401, "UNAUTHENTICATED");

    const supabase = adminClient();
    const user = await ensureUser(supabase, auth);
    let productType: ProductType;
    try {
      productType = await resolveBillingProductType(supabase, user, auth.id, request.nextUrl.searchParams.get("productType"));
    } catch (productError) {
      const message = productError instanceof Error ? productError.message : "INVALID_PRODUCT_TYPE";
      if (message === "RECRUITER_PROFILE_REQUIRED") return jsonError("Un profil recruteur doit être créé avant de gérer cet abonnement.", 403, message);
      if (message === "INVALID_PRODUCT_TYPE") return jsonError("Profil de facturation invalide.", 400, message);
      throw productError;
    }

    const { data: pendingSubscription, error: pendingError } = await supabase
      .from("Subscription")
      .select("id,status")
      .eq("userId", user.id)
      .eq("productType", productType)
      .eq("status", "PENDING")
      .limit(1)
      .maybeSingle();

    if (pendingError) throw new Error(pendingError.message);
    if (pendingSubscription) {
      return jsonError(
        "Un paiement est en attente. Vérifiez son statut avant de modifier l'abonnement.",
        409,
        "PENDING_PAYMENT_BLOCKS_CANCELLATION",
      );
    }

    const { data: subscription, error } = await supabase
      .from("Subscription")
      .select("id,status")
      .eq("userId", user.id)
      .eq("productType", productType)
      .in("status", ["ACTIVE", "TRIAL"])
      .order("createdAt", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!subscription) return jsonError("Abonnement actif introuvable.", 404, "SUBSCRIPTION_NOT_FOUND");

    const now = new Date().toISOString();
    const { data: updated, error: updateError } = await supabase
      .from("Subscription")
      .update({ status: "CANCELED", canceledAt: now, updatedAt: now })
      .eq("id", subscription.id)
      .select("*")
      .single();

    if (updateError) throw new Error(updateError.message);
    return NextResponse.json({ subscription: updated });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Annulation impossible.", 500);
  }
}
