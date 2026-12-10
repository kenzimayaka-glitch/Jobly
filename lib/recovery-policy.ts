// Recovery policy is deliberately separate from legacy signup until full Identity V2 migration.
export const RECOVERY_CODE_TTL_SECONDS = 600;
export const RECOVERY_GRANT_TTL_SECONDS = 300;
export const RECOVERY_MAX_ATTEMPTS = 5;
export function normalizeRecoveryEmail(value: unknown): string {
  if (typeof value !== "string") return "";
  const email = value.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : "";
}
// Provider email OTP length is configurable (6–10). Temporary managed
// activation codes remain exactly six digits in managed-activation-policy.
export const EMAIL_OTP_MIN_LENGTH = 6;
export const EMAIL_OTP_MAX_LENGTH = 10;
export function isProviderEmailOtp(value: unknown): value is string {
  return typeof value === "string" && /^[0-9]{6,10}$/.test(value);
}
export const isRecoveryCode = isProviderEmailOtp;
export function validateRecoveryPassword(password: string): string | null {
  if ([...password].length < 8) return "Le mot de passe doit contenir au moins 8 caractères.";
  if ([...password].length > 64 || new TextEncoder().encode(password).length > 72) return "Le mot de passe est trop long.";
  return null;
}
