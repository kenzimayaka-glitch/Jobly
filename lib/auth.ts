import { getSupabaseClient } from "./supabase";
import { getJoblySessionManager } from "./session-manager";
import { assertPasswordNotPwned } from "./pwnedPasswords";
import { validateRecoveryPassword } from "./recovery-policy";
import { JOBLY_IDENTITY_V2, validateIdentityPassword } from "./identity-v2";
import { MANAGED_ACTIVATION_ENABLED } from "./managed-activation-policy";

function translateAuthError(message: string) {
  const normalized = message.toLowerCase();
  if (normalized.includes("invalid login credentials")) return "Username ou mot de passe incorrect.";
  if (normalized.includes("email not confirmed")) return "Votre adresse e-mail doit d'abord être confirmée.";
  if (normalized.includes("user not found") || normalized.includes("signups not allowed")) return "Aucun compte JOBLY ne correspond à ces informations.";
  if (normalized.includes("too many requests")) return "Trop de tentatives. Patientez quelques instants puis réessayez.";
  if (normalized.includes("rate limit")) return "Trop de demandes de code. Patientez quelques instants puis réessayez.";
  if (normalized.includes("password")) return "Le mot de passe ne respecte pas les règles de sécurité.";
  return message || "Opération impossible. Réessayez.";
}

export function validatePassword(password: string) {
  if (JOBLY_IDENTITY_V2) return validateIdentityPassword(password);
  if (password.length < 6) return "Le mot de passe doit contenir au moins 6 caractères.";
  if (!/[a-z]/.test(password)) return "Le mot de passe doit contenir une minuscule.";
  if (!/[A-Z]/.test(password)) return "Le mot de passe doit contenir une majuscule.";
  if (!/\d/.test(password)) return "Le mot de passe doit contenir un chiffre.";
  if (!/[^A-Za-z0-9]/.test(password)) return "Le mot de passe doit contenir un caractère spécial.";
  return null;
}

export async function requestEmailOtp(email: string) {
  const value = email.trim().toLowerCase();
  if (!value.includes("@")) throw new Error("Entre une adresse e-mail valide.");
  const { error } = await getSupabaseClient().auth.signInWithOtp({
    email: value,
    options: {
      shouldCreateUser: true,
      emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
    },
  });
  if (error) throw new Error(translateAuthError(error.message));
  return { email: value };
}

export async function verifyEmailOtp(email: string, token: string) {
  const value = email.trim().toLowerCase();
  const { data, error } = await getSupabaseClient().auth.verifyOtp({ email: value, token, type: "email" });
  if (error) throw new Error(translateAuthError(error.message));
  if (!data.session) throw new Error("Le code est valide mais la session n'a pas pu être créée.");
  return data;
}

export async function loginWithUsernamePassword(username: string, password: string) {
  if (!username.trim() || !password) throw new Error("Username et mot de passe sont obligatoires.");
  const response = await fetch("/api/auth/username/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: username.trim(), password }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.message || "Connexion impossible.");
  const { access_token, refresh_token } = body;
  if (!access_token || !refresh_token) throw new Error("La session n'a pas pu être créée.");
  const session = await getJoblySessionManager().setSession(access_token, refresh_token);
  return { session, user: session.user };
}

export async function completeSignupProfile(payload: {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  country: string;
  username: string;
  privacyAccepted: boolean;
}) {
  const sessionManager = getJoblySessionManager();
  const response = await sessionManager.authenticatedFetch("/api/auth/complete-signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.message || "Impossible de finaliser le compte.");
  return body;
}

// 15/09/2026 : sur demande, la seule contrainte sur le username est
// désormais l'unicité — plus de règle de format (lettres/chiffres/./_
// uniquement, 3-15 caractères). On garde un garde-fou technique minimal
// (non vide, longueur raisonnable pour la colonne en base) mais on ne
// rejette plus un username pour sa forme.
export function isValidUsernameFormat(value: string) {
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= 40;
}

export async function checkUsernameAvailable(username: string): Promise<boolean> {
  const value = username.trim().toLowerCase();
  if (!isValidUsernameFormat(value)) return false;
  const url=`/api/auth/username/check?username=${encodeURIComponent(value)}`;
  const response = JOBLY_IDENTITY_V2||MANAGED_ACTIVATION_ENABLED ? await getJoblySessionManager().authenticatedFetch(url,{cache:"no-store"}) : await fetch(url,{cache:"no-store"});
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.message || "Vérification du username impossible.");
  return Boolean(body.available);
}

export async function requestPasswordReset(email: string) {
  const value = email.trim().toLowerCase();
  if (!value.includes("@")) throw new Error("Entre l'adresse e-mail associée au compte.");
  const { error } = await getSupabaseClient().auth.resetPasswordForEmail(value, {
    redirectTo: `${window.location.origin}/auth/reset-password`,
  });
  if (error) throw new Error(translateAuthError(error.message));
}

export async function updatePassword(password: string) {
  const passwordError = validateRecoveryPassword(password);
  if (passwordError) throw new Error(passwordError);
  await assertPasswordNotPwned(password);
  const { error } = await getSupabaseClient().auth.updateUser({ password });
  if (error) throw new Error(translateAuthError(error.message));
}

export async function signInWithGoogle() {
  const { error } = await getSupabaseClient().auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
      queryParams: { prompt: "select_account" },
    },
  });
  if (error) throw new Error(error.message || "Connexion Google impossible.");
}
export async function suggestJoblyIdentifier(lastName: string): Promise<string> {
  const response=await getJoblySessionManager().authenticatedFetch("/api/auth/username/suggest",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({lastName})});
  const body=await response.json().catch(()=>({}));
  if(!response.ok||typeof body.identifier!=="string") throw new Error(body.message||"Attribution momentanément indisponible.");
  return body.identifier;
}
