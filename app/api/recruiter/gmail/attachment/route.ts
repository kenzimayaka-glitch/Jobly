import { NextRequest, NextResponse } from "next/server";
import { getGmailAccessToken, RecruiterGmailAccessError } from "../../../../../lib/gmailServer";
import { gmailApplicationOwnerAllowed } from "../../../../../lib/b5-release-boundaries";

function b64urlToBuffer(data: string) { return Buffer.from(data.replace(/-/g, "+").replace(/_/g, "/"), "base64"); }

export async function GET(req: NextRequest) {
  try {
    const applicationId = new URL(req.url).searchParams.get("applicationId");
    if (!applicationId) return NextResponse.json({ message: "Candidature manquante." }, { status: 400 });
    const { token, context } = await getGmailAccessToken(req);
    const { data: application, error } = await context.supabase.from("Application").select("id,recruiterJobId,sourceType,sourceRecruiterUserId,sourceMessageId,sourceAttachmentId,sourceFilename").eq("id", applicationId).maybeSingle();
    if (error) throw new Error(error.message);
    if (!application?.sourceMessageId) return NextResponse.json({ message: "Pièce jointe Gmail indisponible." }, { status: 404 });
    let jobOwnerId=null;
    if(application.recruiterJobId){
      const {data:job,error:jobError}=await context.supabase.from("RecruiterJob").select("recruiterUserId").eq("id",application.recruiterJobId).maybeSingle();
      if(jobError)throw new Error(jobError.message);
      jobOwnerId=job?.recruiterUserId??null;
    }
    if(!gmailApplicationOwnerAllowed({sourceType:application.sourceType,sourceRecruiterUserId:application.sourceRecruiterUserId,hasRecruiterJob:Boolean(application.recruiterJobId),jobOwnerId},context.user.id))return NextResponse.json({message:"Accès refusé."},{status:403});
    const url = "https://gmail.googleapis.com/gmail/v1/users/me/messages/" + encodeURIComponent(application.sourceMessageId);
    const options: RequestInit = { headers: { Authorization: "Bearer " + token }, cache: "no-store", redirect: "error" };
    const response = await fetch(application.sourceAttachmentId
      ? url + "/attachments/" + encodeURIComponent(application.sourceAttachmentId)
      : url + "?format=full", options);
    if (!response.ok) return NextResponse.json({ message: "Impossible de récupérer le CV Gmail." }, { status: response.status >= 400 ? response.status : 502 });
    const result = await response.json();
    let encoded: unknown = result?.data;
    if (!application.sourceAttachmentId) {
      // Gmail may place the PDF directly in a MIME part. Use the same depth-first order as import.
      if (result?.id !== application.sourceMessageId) return NextResponse.json({ message: "Message Gmail indisponible." }, { status: 404 });
      const pending = [result.payload];
      encoded = null;
      while (pending.length) {
        const part = pending.pop();
        if (!part) continue;
        if (String(part.filename || "").toLowerCase().endsWith(".pdf") && (part.body?.attachmentId || part.body?.data)) {
          if (part.filename === application.sourceFilename && !part.body?.attachmentId) encoded = part.body.data;
          break;
        }
        if (Array.isArray(part.parts)) {
          for (let i = part.parts.length - 1; i >= 0; i--) pending.push(part.parts[i]);
        }
      }
    }
    if (typeof encoded !== "string" || !encoded) return NextResponse.json({ message: "Pièce jointe Gmail indisponible." }, { status: 404 });
    if (encoded.length > 16 * 1024 * 1024) return NextResponse.json({ message: "CV trop volumineux." }, { status: 413 });
    const bytes = b64urlToBuffer(encoded);
    if (bytes.length > 12 * 1024 * 1024 || bytes.subarray(0,5).toString("ascii") !== "%PDF-") {
      return NextResponse.json({ message: "CV PDF invalide." }, { status: 415 });
    }
    return new NextResponse(new Uint8Array(bytes), { status: 200, headers: {
      "Content-Type": "application/pdf", "X-Content-Type-Options": "nosniff",
      "Content-Disposition": "inline; filename=\"" + String(application.sourceFilename || "CV.pdf").replace(/[^a-zA-Z0-9._-]/g, "_") + "\"",
      "Cache-Control": "private, no-store"
    } });
  } catch (error) { if (error instanceof RecruiterGmailAccessError) return NextResponse.json({message:error.message},{status:error.status}); return NextResponse.json({ message: error instanceof Error ? error.message : "CV Gmail indisponible." }, { status: 500 }); }
}
