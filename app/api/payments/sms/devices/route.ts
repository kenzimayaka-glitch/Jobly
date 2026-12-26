export async function GET(request: NextRequest) {
  try {
    const auth = await getAuthUser(request);
    if (!auth) return err("Session requise.", 401, "UNAUTHENTICATED");
    const supabase = adminClient();
    const actor = await ensureUser(supabase, auth);
    if (String(actor.role).toUpperCase() !== "ADMIN") return err("Accès réservé au compte ADMIN maître.", 403, "FORBIDDEN");
    const { data: identity, error: identityError } = await supabase.from("AdminIdentity").select("active")
      .eq("authUserId", auth.id).eq("ownerUserId", actor.id).maybeSingle();
    if (identityError) throw new Error(identityError.message);
    if (!identity?.active) return err("Identité ADMIN maître inactive.", 403, "ADMIN_IDENTITY_INACTIVE");

    // A remote revocation or the active-device pagination limit can hide a locally
    // saved pairing. Only explicitly requested devices may include revoked rows.
    const query = request.nextUrl?.searchParams ?? new URL(request.url).searchParams;
    const filters = query.getAll("localIds");
    const ids = filters.length ? filters[0].toLowerCase().split(",") : [];
    const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
    if (filters.length > 1 || ids.length > 10 || new Set(ids).size !== ids.length || ids.some(id => !uuid.test(id))) {
      return err("Identifiants de téléphones invalides.", 400, "INVALID_DEVICE_IDS");
    }
    const selection = supabase.from("PaymentSmsDevice")
      .select("id,label,provider,merchantAccount,timeZone,senderIds,status,lastSeenAt,createdAt,revokedAt");
    const { data: devices, error } = await (ids.length
      ? selection.in("id", ids)
      : selection.eq("status", "ACTIVE"))
      .order("createdAt", { ascending: false })
      .limit(ids.length || 50);
    if (error) throw new Error(error.message);
    return NextResponse.json({ devices: devices || [] }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return err(error instanceof Error ? error.message : "Liste des téléphones indisponible.", 500);
  }
}

import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { adminClient, ensureUser, getAuthUser } from "../../../../../lib/server-auth";
import type { PaymentSmsProvider } from "../../../../../lib/paymentSms/parser";

const err = (message: string, status: number, code = message) => NextResponse.json({ error: code, message }, { status });

function normalizeAccount(value: unknown): string | null {
  const raw = String(value || "").trim();
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 9) return "237" + digits;
  if (digits.length === 12 && digits.startsWith("237")) return digits;
  if (digits.length < 9 || digits.length > 15) return null;
  return digits;
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getAuthUser(request);
    if (!auth) return err("Session requise.", 401, "UNAUTHENTICATED");
    const supabase = adminClient();
    const actor = await ensureUser(supabase, auth);
    if (String(actor.role).toUpperCase() !== "ADMIN") return err("Accès réservé au compte ADMIN maître.", 403, "FORBIDDEN");
    const { data: identity, error: identityError } = await supabase.from("AdminIdentity").select("active")
      .eq("authUserId", auth.id).eq("ownerUserId", actor.id).maybeSingle();
    if (identityError) throw new Error(identityError.message);
    if (!identity?.active) return err("Identité ADMIN maître inactive.", 403, "ADMIN_IDENTITY_INACTIVE");

    const body = await request.json().catch(() => ({}));
    const provider = String(body.provider || "").toUpperCase() as PaymentSmsProvider;
    if (provider !== "SMS_MTN" && provider !== "SMS_ORANGE") return err("Opérateur SMS invalide.", 400, "INVALID_PROVIDER");
    const label = String(body.label || "Téléphone marchand Jobly").trim().slice(0, 100);
    const timeZone = String(body.timeZone || "Africa/Douala").trim();
    try { new Intl.DateTimeFormat("en-US", { timeZone }).format(new Date()); }
    catch { return err("Fuseau horaire invalide.", 400, "INVALID_TIME_ZONE"); }
    const merchantAccount = normalizeAccount(body.merchantAccount);
    const senderIds = Array.isArray(body.senderIds)
      ? [...new Set(body.senderIds.map((value: unknown) => String(value || "").normalize("NFKC").trim().replace(/\s+/g, " ").toUpperCase()).filter((value: string) => value.length > 0 && value.length <= 120))]
      : [];
    if (!merchantAccount) return err("Numéro marchand invalide.", 400, "INVALID_MERCHANT_ACCOUNT");
    const { data: providerConfig, error: providerConfigError } = await supabase
      .from("PaymentSmsProviderConfig")
      .select("merchantAccount,isActive")
      .eq("provider", provider)
      .maybeSingle();
    if (providerConfigError) throw new Error("PAYMENT_SMS_CONFIG_READ_FAILED");
    if (!providerConfig?.isActive) return err("Configure d’abord le code marchand et le numéro central de cet opérateur.", 409, "PROVIDER_CONFIG_REQUIRED");
    if (String(providerConfig.merchantAccount).replace(/\D/g, "") !== merchantAccount.replace(/\D/g, "")) {
      return err("Le numéro de cette SIM ne correspond pas au compte marchand central. Mets à jour la configuration ou vérifie la nouvelle SIM.", 409, "MERCHANT_ACCOUNT_CONFIG_MISMATCH");
    }
    if (!label) return err("Nom du téléphone requis.", 400, "DEVICE_LABEL_REQUIRED");
    if (!senderIds.length || senderIds.length > 10) return err("Configurez entre 1 et 10 noms d'expéditeurs exacts.", 400, "SENDER_ALLOWLIST_REQUIRED");

    const deviceToken = crypto.randomBytes(32).toString("base64url");
    const tokenHash = crypto.createHash("sha256").update(deviceToken).digest("hex");
    const { data: device, error } = await supabase.from("PaymentSmsDevice").insert({
      label, provider, merchantAccount, timeZone, senderIds, tokenHash, status: "ACTIVE", createdByUserId: actor.id,
    }).select("id,label,provider,merchantAccount,timeZone,senderIds,status,createdAt").single();
    if (error) throw new Error(error.message);

    const { error: auditError } = await supabase.from("CEOAuditLog").insert({
      adminUserId: actor.id,
      action: "PAYMENT_SMS_DEVICE_PROVISIONED",
      endpoint: "/api/payments/sms/devices",
      metadata: { deviceId: device.id, provider, merchantAccountLast4: merchantAccount.slice(-4), senderIds },
    });
    if (auditError) {
      await supabase.from("PaymentSmsDevice").update({ status: "REVOKED", revokedAt: new Date().toISOString() }).eq("id", device.id);
      throw new Error("DEVICE_CREATED_BUT_AUDIT_FAILED: " + auditError.message);
    }

    // The raw token is shown once. The Android app must store it in Android Keystore.
    return NextResponse.json({ device, deviceToken }, { status: 201 });
  } catch (error) {
    return err(error instanceof Error ? error.message : "Provisionnement du téléphone impossible.", 500);
  }
}
