import { NextRequest, NextResponse } from "next/server";
import { adminClient, authUser, ensureUser } from "../../../../../../lib/mobilityB4Server";

export async function POST(req: NextRequest) {
  try {
    const auth = await authUser(req);
    if (!auth) return NextResponse.json({ message: "Session requise." }, { status: 401 });
    const db = adminClient();
    const user = await ensureUser(db, auth);
    if (String(user.role || "").toUpperCase() !== "ADMIN") {
      return NextResponse.json({ message: "Vérification des décaissements réservée à un administrateur Jobly." }, { status: 403 });
    }
    const body = await req.json().catch(() => ({}));
    const transactionId = String(body.transactionId || "").trim();
    if (!transactionId || body.confirmExternalTransfer !== true) {
      return NextResponse.json({ message: "Identifiant et confirmation explicite du transfert externe requis." }, { status: 400 });
    }
    const lookup = await db.from("MobilityFundingTransaction").select("transactionType").eq("id",transactionId).maybeSingle();
    if(lookup.error) throw new Error(lookup.error.message);
    if(!lookup.data) return NextResponse.json({message:"Transaction introuvable."},{status:404});
    const { data, error } = await db.rpc(lookup.data.transactionType === "REPAYMENT" ? "mobility_verify_repayment" : "mobility_verify_funding_disbursement", {
      p_transaction_id: transactionId,
      p_admin_user_id: String(user.id),
    });
    if (error) {
      const message = String(error.message || "Vérification impossible.");
      const clientError = /MOBILITY_(ADMIN_REQUIRED|TRANSACTION_NOT_FOUND|TRANSACTION_NOT_VERIFIABLE|REPAYMENT_TERMS_INVALID|REPAYMENT_FUNDING_UNVERIFIED|DISBURSEMENT_EXCEEDS_ALLOCATION|REPAYMENT_[A-Z_]+)/.test(message);
      return NextResponse.json({ message }, { status: clientError ? 422 : 500 });
    }
    return NextResponse.json({ transaction: data, message: "Transfert externe contrôlé et confirmé." });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Vérification du décaissement impossible." }, { status: 500 });
  }
}
