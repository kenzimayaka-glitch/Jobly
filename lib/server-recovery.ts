import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { adminClient } from "./server-auth";
import { hashRateLimitSubject } from "./server-security";
import { RECOVERY_MAX_ATTEMPTS } from "./recovery-policy";

export type RecoveryProof = {
  kind: "challenge" | "grant"; nonce: string; expiresAt: number; email: string;
  userId?: string; accessToken?: string; refreshToken?: string; identifier?: string;
  mode: "password" | "identifier";
};

function secret() {
  const key = process.env.JOBLY_RECOVERY_SECRET || process.env.JOBLY_RATE_LIMIT_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || "";
  if (key.length < 32) throw new Error("RECOVERY_SECRET_UNAVAILABLE");
  return key;
}
function encryptionKey() {
  return createHash("sha256").update("jobly-recovery:v1:" + secret()).digest();
}
export function sealRecoveryProof(proof: RecoveryProof): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  cipher.setAAD(Buffer.from("jobly-recovery:v1"));
  const body = Buffer.concat([cipher.update(JSON.stringify(proof), "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), body].map(x => x.toString("base64url")).join(".");
}
export function openRecoveryProof(raw: string | undefined, kind: RecoveryProof["kind"]): RecoveryProof | null {
  try {
    if (!raw || raw.length > 3900) return null;
    const [iv, tag, body, ...extra] = raw.split(".").map(x => Buffer.from(x, "base64url"));
    if (extra.length || iv.length !== 12 || tag.length !== 16) return null;
    const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), iv);
    decipher.setAAD(Buffer.from("jobly-recovery:v1"));
    decipher.setAuthTag(tag);
    const proof = JSON.parse(Buffer.concat([decipher.update(body), decipher.final()]).toString("utf8")) as RecoveryProof;
    if (proof.kind !== kind || !Number.isSafeInteger(proof.expiresAt) || proof.expiresAt <= Date.now() ||
        !/^[0-9a-f]{48}$/.test(proof.nonce) || !proof.email ||
        !["password", "identifier"].includes(proof.mode)) return null;
    return proof;
  } catch { return null; }
}
export function recoveryNonce() { return randomBytes(24).toString("hex"); }

// Existing service-only ledger. The fixed epoch and per-proof hash give an
// atomic unique reservation independent of fixed rate-window boundaries.
// Entries expire only after the proof expires; reuse is denied on conflict.
async function claim(db: ReturnType<typeof adminClient>, scope: string, subject: string, expiresAt: number) {
  const { error } = await db.from("JoblyRateLimitBucket").insert({
    scope, keyHash: hashRateLimitSubject(subject, secret()), windowStart: "1970-01-01T00:00:00.000Z",
    requestCount: 1, expiresAt: new Date(expiresAt + 60_000).toISOString(),
  });
  if (!error) return true;
  if (error.code === "23505") return false;
  throw new Error("RECOVERY_LEDGER_UNAVAILABLE");
}
export async function reserveRecoveryAttempt(db: ReturnType<typeof adminClient>, proof: RecoveryProof) {
  for (let i = 0; i < RECOVERY_MAX_ATTEMPTS; i++) {
    if (await claim(db, "recovery:attempt", proof.nonce + ":" + i, proof.expiresAt)) return true;
  }
  return false;
}
export async function consumeRecoveryProof(db: ReturnType<typeof adminClient>, proof: RecoveryProof) {
  return claim(db, "recovery:" + proof.kind, proof.nonce, proof.expiresAt);
}
