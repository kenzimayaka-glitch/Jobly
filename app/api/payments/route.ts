import { NextRequest, NextResponse } from "next/server";
import { adminClient, ensureUser, getAuthUser } from "../../../lib/server-auth";

const err = (message: string, status: number, code = message) => NextResponse.json({ error: code, message }, { status });

export async function GET(request: NextRequest) {
  try {
    const auth = await getAuthUser(request);
    if (!auth) return err("Session requise.", 401, "UNAUTHENTICATED");
    const supabase = adminClient();
    const user = await ensureUser(supabase, auth);
    const params = request.nextUrl.searchParams;
    const page = Math.max(1, Number(params.get("page") || 1));
    const limit = Math.min(50, Math.max(1, Number(params.get("limit") || 20)));
    const status = params.get("status");
    let query = supabase.from("Payment").select("*", { count: "exact" })
      .eq("userId", user.id)
      .order("createdAt", { ascending: false })
      .range((page - 1) * limit, page * limit - 1);
    if (status) query = query.eq("status", status);
    const { data, error, count } = await query;
    if (error) throw new Error(error.message);
    return NextResponse.json({ payments: data || [], page, limit, total: count || 0 });
  } catch (error) {
    return err(error instanceof Error ? error.message : "Historique indisponible.", 500);
  }
}

export async function POST(request: NextRequest) {
  const auth = await getAuthUser(request);
  if (!auth) return err("Session requise.", 401, "UNAUTHENTICATED");
  // Single subscription checkout entry point. The old endpoint created an
  // external payment intent for an existing subscription and bypassed SMS.
  return err("Utilisez la souscription Mobile Money par SMS. Retrouvez les demandes en attente dans votre abonnement.", 409, "SUBSCRIPTION_SMS_ONLY");
}
