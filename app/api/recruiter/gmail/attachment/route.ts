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
    if (!application?.sourceMessageId || !application.sourceAttachmentId) return NextResponse.json({ message: "Pièce jointe Gmail indisponible." }, { status: 404 });
    let jobOwnerId=null;
    if(application.recruiterJobId){
      const {data:job,error:jobError}=await context.supabase.from("RecruiterJob").select("recruiterUserId").eq("id",application.recruiterJobId).maybeSingle();
      if(jobError)throw new Error(jobError.message);
      jobOwnerId=job?.recruiterUserId??null;
    }
    if(!gmailApplicationOwnerAllowed({sourceType:application.sourceType,sourceRecruiterUserId:application.sourceRecruiterUserId,hasRecruiterJob:Boolean(application.recruiterJobId),jobOwnerId},context.user.id))return NextResponse.json({message:"Accès refusé."},{status:403});
    const response = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(application.sourceMessageId)}/attachments/${encodeURIComponent(application.sourceAttachmentId)}`, { headers: { Authorization: `Bearer ${token}` } });
    const result = await response.json();
    if (!response.ok || !result.data) return NextResponse.json({ message: "Impossible de récupérer le CV Gmail." }, { status: response.status || 502 });
    return new NextResponse(b64urlToBuffer(result.data), { status: 200, headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${String(application.sourceFilename || "CV.pdf").replace(/[^a-zA-Z0-9._-]/g, "_")}"`, "Cache-Control": "private, no-store" } });
  } catch (error) { if (error instanceof RecruiterGmailAccessError) return NextResponse.json({message:error.message},{status:error.status}); return NextResponse.json({ message: error instanceof Error ? error.message : "CV Gmail indisponible." }, { status: 500 }); }
}
