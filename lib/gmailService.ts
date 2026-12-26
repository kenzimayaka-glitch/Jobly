export type GmailConnection = {
  connected: boolean;
  email: string | null;
  connectedAt: string | null;
};

const empty = (): GmailConnection => ({ connected: false, email: null, connectedAt: null });
const oauthKey = "jobly-recruiter-gmail";
const ownerKey = oauthKey + "-owner";

export function getGmailConnection(): GmailConnection {
  // Never show a previous recruiter's connection during session restoration.
  return empty();
}

export async function refreshGmailConnection(): Promise<GmailConnection> {
  const { getSupabaseClient } = await import("./supabase");
  const supabase = getSupabaseClient();
  try { window.localStorage.removeItem("jobly:gmail-connection"); } catch {}
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return empty();
  const res = await fetch("/api/recruiter/gmail/status", {
    headers: { Authorization: "Bearer " + session.access_token },
    cache: "no-store", redirect: "error",
  });
  if (!res.ok) return empty();
  const result = await res.json();
  const current = await supabase.auth.getSession();
  if (current.data.session?.access_token !== session.access_token || result?.connected !== true) return empty();
  return { connected: true, email: result.email, connectedAt: result.connectedAt };
}

// This separate client receives an authorization code only. It can persist
// the PKCE verifier in this tab, never a second session or Google credentials.
async function gmailOAuth() {
  const { createClient } = await import("@supabase/supabase-js");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Connexion Gmail indisponible.");
  const verifier = oauthKey + "-code-verifier";
  return createClient(url, key, { auth: {
    flowType: "pkce", detectSessionInUrl: false, autoRefreshToken: false,
    storageKey: oauthKey,
    storage: {
      getItem: (name: string) => name === verifier ? sessionStorage.getItem(name) : null,
      setItem(name: string, value: string) { if (name === verifier) sessionStorage.setItem(name, value); },
      removeItem(name: string) { if (name === verifier) sessionStorage.removeItem(name); },
    },
  } });
}

export async function connectGmail(): Promise<void> {
  const { getSupabaseClient } = await import("./supabase");
  const { data: { session } } = await getSupabaseClient().auth.getSession();
  if (!session?.user.email) throw new Error("Session Jobly requise.");
  const client = await gmailOAuth();
  sessionStorage.setItem(ownerKey, JSON.stringify({ id: session.user.id, started: Date.now() }));
  const { error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: window.location.origin + "/auth/callback?next=/recruiter/settings&gmail=1",
      scopes: "openid email profile https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send",
      queryParams: { access_type: "offline", prompt: "consent" },
    },
  });
  if (error) {
    sessionStorage.removeItem(ownerKey);
    throw new Error("Connexion Google impossible.");
  }
}

export async function finishGmailConnection(code: string | null) {
  const pending = sessionStorage.getItem(ownerKey);
  sessionStorage.removeItem(ownerKey);
  const denied = new Error("Vérifiez le compte Google et les autorisations Gmail.");
  if (!pending || !code) throw denied;
  const owner = JSON.parse(pending);
  const elapsed = Date.now() - owner?.started;
  if (!Number.isFinite(elapsed) || elapsed < 0 || elapsed > 600_000) throw denied;
  const { getSupabaseClient } = await import("./supabase");
  const primary = getSupabaseClient();
  const { data: { session } } = await primary.auth.getSession();
  if (!session || owner.id !== session.user.id) throw denied;
  const oauth = await gmailOAuth();
  const exchanged = await oauth.auth.exchangeCodeForSession(code);
  const google = exchanged.data.session;
  const current = await primary.auth.getSession();
  if (exchanged.error || !google?.provider_token || google.user.id !== owner.id ||
      current.data.session?.access_token !== session.access_token) throw denied;
  const response = await fetch("/api/recruiter/gmail/connect", {
    method: "POST", redirect: "error", cache: "no-store", referrerPolicy: "no-referrer",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
    body: JSON.stringify({
      accessToken: google.provider_token,
      refreshToken: google.provider_refresh_token || null,
    }),
  });
  if (!response.ok || (await response.json())?.connected !== true) throw denied;
  if (!(await refreshGmailConnection()).connected) throw denied;
}

export async function disconnectGmail(): Promise<void> {
  const { getSupabaseClient } = await import("./supabase");
  const { data: { session } } = await getSupabaseClient().auth.getSession();
  if (!session) throw new Error("Session Jobly requise.");
  const response = await fetch("/api/recruiter/gmail/status", {
    method: "DELETE", redirect: "error", cache: "no-store",
    headers: { Authorization: "Bearer " + session.access_token },
  });
  if (!response.ok || (await response.json())?.connected !== false) throw new Error("Déconnexion Gmail impossible.");
  try { window.localStorage.removeItem("jobly:gmail-connection"); } catch {}
}

export async function fetchCVsFromGmail(): Promise<never[]> {
  throw new Error("L'import Gmail réel arrive dans l'étape d'ingestion serveur sécurisée.");
}

export async function sendEmailFromRecruiter({
  to,
  subject,
  body,
  expectedToken,
}: { to: string; subject: string; body: string; expectedToken?: string }) {
  const { getSupabaseClient } = await import("./supabase");
  const { data } = await getSupabaseClient().auth.getSession();
  if (!data.session) throw new Error("Session Jobly requise.");

  if (expectedToken !== undefined && expectedToken !== data.session.access_token) {
    throw new Error("Session modifiée. Envoi annulé.");
  }

  const res = await fetch("/api/recruiter/gmail/send", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session.access_token}` },
    body: JSON.stringify({ to, subject, body }),
  });
  const result = await res.json();
  if (!res.ok) throw new Error(result.message || "Envoi Gmail impossible.");
  return result;
}

export async function detectReferralByEmail() { return []; }
export async function fetchFromWhatsApp() { return []; }
