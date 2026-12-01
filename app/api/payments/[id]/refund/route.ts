import { NextRequest, NextResponse } from "next/server";
import { adminClient, ensureUser, getAuthUser } from "../../../../../lib/server-auth";
const err = (message: string, status: number, code = message) => NextResponse.json({ error: code, message }, { status });

// Internal recording only; no operator transfer is initiated by this endpoint.
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await getAuthUser(request);
    if (!auth) return err("Session requise.", 401, "UNAUTHENTICATED");
    const sb = adminClient();
    const user = await ensureUser(sb, auth);
    if (!["ADMIN", "FINANCE"].includes(user.role)) return err("Accès administrateur requis.", 403, "FORBIDDEN");
    const { id } = await params;
    const { data, error } = await sb.rpc("jobly_record_refund", { p_payment_id: id });
    if (error) {
      if (error.code === "P0002") return err("Paiement introuvable.", 404, "PAYMENT_NOT_FOUND");
      if (error.code === "22023") return err("Seul un paiement réussi peut être remboursé.", 422, "INVALID_PAYMENT_TRANSITION");
      if (error.code === "23514") return err("Abonnement incohérent : remboursement non enregistré.", 409, "REFUND_SUBSCRIPTION_MISMATCH");
      return err("Remboursement impossible.", 500, "REFUND_TRANSACTION_FAILED");
    }
    if (!data?.payment || data.payment.status !== "REFUNDED") return err("Remboursement non confirmé.", 500, "REFUND_TRANSACTION_FAILED");
    return NextResponse.json(data);
  } catch {
    return err("Remboursement impossible.", 500, "REFUND_TRANSACTION_FAILED");
  }
}
