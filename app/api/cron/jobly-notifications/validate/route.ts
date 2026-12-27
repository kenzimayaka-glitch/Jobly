import { timingSafeEqual } from "node:crypto";
import { validateJoblyFederatedSender } from "../../../../../lib/jobly-fcm-wif";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

function empty(status: number) {
  return new Response(null, {status, headers: {"Cache-Control": "no-store"}});
}

// Separate, opt-in credential. Never distribute the queue processor's cron token.
export async function POST(req: Request) {
  // A retained credential must never reopen the diagnostic endpoint on redeploy.
  const start = process.env.JOBLY_FCM_VALIDATION_STARTED_AT ?? "";
  const since = Date.parse(start);
  const elapsed = Date.now() - since;
  if (!Number.isFinite(since) || new Date(since).toISOString() !== start ||
      elapsed < 0 || elapsed >= 60 * 60 * 1000) return empty(404);
  const secret = process.env.JOBLY_FCM_VALIDATION_SECRET;
  if (!secret || !/^[A-Za-z0-9_-]{32,128}$/.test(secret) ||
      secret === process.env.CRON_SECRET || secret === process.env.JOBLY_NOTIFICATIONS_CRON_SECRET) return empty(404);
  const supplied = Buffer.from(req.headers.get("authorization") || "");
  const expected = Buffer.from("Bearer " + secret);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return empty(401);
  // Next can represent a zero-length POST as an empty stream.
  if (new URL(req.url).search || (req.body && !(await req.body.getReader().read()).done)) return empty(400);
  const valid = await validateJoblyFederatedSender(req.headers.get("x-vercel-oidc-token"));
  return empty(valid ? 204 : 503);
}
