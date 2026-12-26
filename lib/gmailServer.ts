import crypto from "node:crypto";
import { adminClient, ensureUser, getAuthUser } from "./server-auth";
import type { NextRequest } from "next/server";
import { getActivePlanCode } from "./entitlements";

function encryptionKey() {
  const root = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!root) throw new Error("SUPABASE_SERVICE_ROLE_KEY manquante côté serveur.");
  return crypto.createHash("sha256").update(`jobly-gmail:${root}`).digest();
}

export function encryptToken(value: string) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv.toString("base64url"), tag.toString("base64url"), ciphertext.toString("base64url")].join(".");
}

export function decryptToken(value: string) {
  const [ivRaw, tagRaw, ciphertextRaw] = value.split(".");
  if (!ivRaw || !tagRaw || !ciphertextRaw) throw new Error("Jeton Gmail chiffré invalide.");
  const decipher = crypto.createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivRaw, "base64url"));
  decipher.setAuthTag(Buffer.from(tagRaw, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(ciphertextRaw, "base64url")), decipher.final()]).toString("utf8");
}

export async function recruiterContext(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (!authUser) return null;
  const supabase = adminClient();
  const user = await ensureUser(supabase, authUser);
  return { authUser, supabase, user };
}

export class RecruiterGmailAccessError extends Error {
  constructor(message: string, public status: number) { super(message); }
}
type RecruiterContext = NonNullable<Awaited<ReturnType<typeof recruiterContext>>>;
const hasRecruiterGmailEntitlement = (plan: string) => new Set(["PREMIUM", "PRO"]).has(plan);
async function assertRecruiterGmailEntitlement(context: RecruiterContext) {
  if (!["RECRUITER", "ADMIN"].includes(String(context.user.role))) throw new RecruiterGmailAccessError("Espace recruteur requis.", 403);
  const plan = await getActivePlanCode(context.supabase, context.user.id, "RECRUITER");
  if (!hasRecruiterGmailEntitlement(plan)) throw new RecruiterGmailAccessError("Gmail ATS nécessite Premium ou Pro.", 403);
}
export async function saveGmailTokens(req: NextRequest, payload: { email: string; accessToken?: string | null; refreshToken?: string | null; scopes?: string[] }) {
  const context = await recruiterContext(req);
  if (!context) throw new RecruiterGmailAccessError("Session Jobly requise.", 401);
  await assertRecruiterGmailEntitlement(context);
  const now = new Date();
  const { supabase, user } = context;
  const record = {
    recruiterUserId: user.id,
    googleEmail: payload.email,
    encryptedAccessToken: payload.accessToken ? encryptToken(payload.accessToken) : null,
    encryptedRefreshToken: payload.refreshToken ? encryptToken(payload.refreshToken) : null,
    accessTokenExpiresAt: payload.accessToken ? new Date(now.getTime() + 55 * 60 * 1000).toISOString() : null,
    scopes: payload.scopes || [],
    updatedAt: now.toISOString(),
  };
  const { error } = await supabase.from("RecruiterGmailConnection").upsert(record, { onConflict: "recruiterUserId" });
  if (error) throw new Error(error.message);
  return { connected: true, email: payload.email, connectedAt: now.toISOString() };
}

function googleClientCredentials() {
  const clientId = process.env.GOOGLE_CLIENT_ID || process.env.SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET || process.env.SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error("Credentials Google serveur manquantes (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET).");
  return { clientId, clientSecret };
}

export async function getGmailAccessToken(req: NextRequest) {
  const context = await recruiterContext(req);
  if (!context) throw new RecruiterGmailAccessError("Session Jobly requise.", 401);
  await assertRecruiterGmailEntitlement(context);
  const { data: connection, error } = await context.supabase.from("RecruiterGmailConnection").select("*").eq("recruiterUserId", context.user.id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!connection?.encryptedAccessToken) throw new Error("Gmail n'est pas connecté.");

  const expiresAt = connection.accessTokenExpiresAt ? new Date(connection.accessTokenExpiresAt).getTime() : 0;
  if (expiresAt > Date.now() + 60_000) return { token: decryptToken(connection.encryptedAccessToken), context };
  if (!connection.encryptedRefreshToken) throw new Error("La session Gmail a expiré. Reconnecte Gmail.");

  if (!connection.updatedAt || !connection.connectedAt) {
    throw new RecruiterGmailAccessError("Reconnexion Gmail requise.", 409);
  }
  const { clientId, clientSecret } = googleClientCredentials();
  const refreshToken = decryptToken(connection.encryptedRefreshToken);
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: refreshToken, grant_type: "refresh_token" }),
    cache: "no-store",
    redirect: "error",
  });
  const refreshed = await response.json().catch(() => null);
  const lifetime = Number(refreshed?.expires_in ?? 3600);
  if (!response.ok || typeof refreshed?.access_token !== "string" || !refreshed.access_token.trim() ||
      !Number.isSafeInteger(lifetime) || lifetime <= 0 || lifetime > 86400) {
    throw new RecruiterGmailAccessError("Impossible de renouveler l'accès Gmail. Reconnecte Gmail.", 502);
  }

  // Consent may have been withdrawn, replaced, or refreshed by another tab
  // while Google was responding. Attach the new token only to this revision.
  const saved = await context.supabase.from("RecruiterGmailConnection").update({
    encryptedAccessToken: encryptToken(refreshed.access_token),
    accessTokenExpiresAt: new Date(Date.now() + lifetime * 1000).toISOString(),
    updatedAt: new Date().toISOString(),
  }).eq("recruiterUserId", context.user.id)
    .eq("connectedAt", connection.connectedAt).eq("updatedAt", connection.updatedAt)
    .select("recruiterUserId").maybeSingle();
  if (saved.error) throw new RecruiterGmailAccessError("Enregistrement Gmail indisponible.", 503);
  if (saved.data?.recruiterUserId !== context.user.id) {
    throw new RecruiterGmailAccessError("La liaison Gmail a changé. Actualisez son état.", 409);
  }
  return { token: refreshed.access_token as string, context };
}

export function gmailRawMessage({ to, subject, body }: { to: string; subject: string; body: string }) {
  return Buffer.from([
    `To: ${to}`,
    `Subject: ${subject}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: 8bit",
    "",
    body,
  ].join("\r\n"), "utf8").toString("base64url");
}
