import { enforceApiRateLimit } from "./server-security";

// The shared RPC accepts windows <= 86400 seconds. Use its atomic daily
// bucket, and a rolling 7-day count of persisted reviews, not an unsupported RPC window.
export async function enforceCareerReviewLimit(request: Request, db: any, userId: string): Promise<Response | null> {
  const since = new Date(Date.now() - 604800 * 1000).toISOString();
  const { count, error } = await db.from("CareerReview").select("id", { count: "exact", head: true })
    .eq("userId", userId).gte("createdAt", since);
  if (error || typeof count !== "number") return Response.json({ code: "ANTI_ABUSE_UNAVAILABLE" }, { status: 503 });
  if (count >= 3) return Response.json({ code: "RATE_LIMITED" }, { status: 429, headers: { "Retry-After": "86400" } });
  return enforceApiRateLimit(request, db, {
    scope: "career-reassess", identity: userId,
    accountWindows: [{ limit: 1, windowSeconds: 86400 }],
    ipWindows: [{ limit: 30, windowSeconds: 86400 }],
    requireIp: true,
  });
}
