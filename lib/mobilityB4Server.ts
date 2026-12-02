// B4-only adapter: reuse the verified Jobly identity and device-session checks.
import type { NextRequest } from "next/server";
import { adminClient, ensureUser, getAuthUser } from "./server-auth";
import { getActivePlanCode } from "./entitlements";
export { adminClient, ensureUser };
export { getAuthUser as authUser };
export { requireRole } from "./mobilityServer";

export async function requirePremium(request: NextRequest) {
  const auth = await getAuthUser(request);
  if (!auth) return { error: "Session requise.", status: 401 as const };
  const sb = adminClient();
  const user = await ensureUser(sb, auth);
  // Mobility Talent rights must not use a Recruiter subscription, expired
  // periods or pending checkouts. Canonical resolver handles trial/promo.
  const plan = await getActivePlanCode(sb, user.id, "TALENT");
  const allowedPlans = new Set(["START", "PREMIUM", "PRO"]);
  if (!allowedPlans.has(plan)) {
    return { error: "Mobility nécessite un pack START, PREMIUM ou PRO actif.", status: 403 as const };
  }
  return { user, sb };
}
