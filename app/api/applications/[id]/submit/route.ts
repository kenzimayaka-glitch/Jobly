import { NextRequest, NextResponse } from "next/server";
import PDFDocument from "pdfkit";
import { ApplicationOfferError, checkApplicationOffer } from "../../../../../lib/applicationOffer";
import { adminClient, ensureUser, getAuthUser } from "../../../../../lib/server-auth";
import { checkWeeklyApplicationQuota } from "../../../../../lib/entitlements";
import { decryptToken, encryptToken } from "../../../../../lib/candidateGmail";

function value(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

function profileValue(profile: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const found = value(profile[key]);
    if (found) return found;
  }
  return null;
}

function base64Url(input: Buffer | string) {
  return Buffer.from(input).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function escapeHeader(input: string) {
  return input.replace(/[\r\n]/g, " ").trim();
}

async function renderCvPdf(text: string): Promise<Buffer> {
  return await new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    const doc = new PDFDocument({ size: "A4", margin: 50 });
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    doc.fontSize(10).text(text, { width: 495, lineGap: 3 });
    doc.end();
  });
}

async function refreshGoogleAccessToken(refreshToken: string) {
  const clientId = process.env.GOOGLE_CLIENT_ID || process.env.SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET || process.env.SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error("Credentials Google serveur manquantes.");
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: refreshToken, grant_type: "refresh_token" }),
    cache: "no-store",
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok || !json.access_token) throw new Error("La connexion Gmail doit être réautorisée.");
  return { accessToken: String(json.access_token), expiresIn: Number(json.expires_in || 3600) };
}

function escapeHtml(input: string) {
  return input.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] || char);
}

function plainTextToHtml(input: string) {
  return escapeHtml(input).replace(/\r?\n/g, "<br>");
}

async function sendGmail(
  accessToken: string,
  from: string,
  to: string,
  bcc: string,
  subject: string,
  body: string,
  cvPdf: Buffer,
  filename: string,
) {
  const boundary = `jobly_${crypto.randomUUID()}`;
  const alternativeBoundary = `jobly_alt_${crypto.randomUUID()}`;
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || "https://jobly-c0651.vercel.app").replace(/\/$/, "");
  const promoUrl = `${appUrl}/decouvrir-jobly?source=application-email`;
  const gifUrl = process.env.JOBLY_EMAIL_PROMO_GIF_URL || `${appUrl}/jobly-email-promo.gif`;
  const htmlBody = `<!doctype html><html><body style="font-family:Arial,sans-serif;font-size:15px;line-height:1.55;color:#1f2937">${plainTextToHtml(body)}<br><br><div style="border-top:1px solid #e5e7eb;padding-top:16px;margin-top:16px"><a href="${promoUrl}" style="text-decoration:none"><img src="${escapeHtml(gifUrl)}" alt="Jobly — Your Career OS" width="420" style="display:block;max-width:100%;height:auto;border:0"></a><div style="margin-top:8px;font-size:12px;color:#64748b">Propulsé par <a href="${promoUrl}" style="color:#22448B;text-decoration:none;font-weight:600">Jobly — Your Career OS</a></div></div></body></html>`;

  const mime = [
    `From: ${escapeHeader(from)}`,
    `To: ${escapeHeader(to)}`,
    `Bcc: ${escapeHeader(bcc)}`,
    `Subject: ${escapeHeader(subject)}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    `Content-Type: multipart/alternative; boundary="${alternativeBoundary}"`,
    "",
    `--${alternativeBoundary}`,
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: 8bit",
    "",
    body + "\n\nPropulsé par Jobly — Your Career OS\n" + promoUrl,
    "",
    `--${alternativeBoundary}`,
    "Content-Type: text/html; charset=UTF-8",
    "Content-Transfer-Encoding: 8bit",
    "",
    htmlBody,
    "",
    `--${alternativeBoundary}--`,
    "",
    `--${boundary}`,
    `Content-Type: application/pdf; name="${escapeHeader(filename)}"`,
    `Content-Disposition: attachment; filename="${escapeHeader(filename)}"`,
    "Content-Transfer-Encoding: base64",
    "",
    cvPdf.toString("base64").match(/.{1,76}/g)?.join("\r\n") || "",
    `--${boundary}--`,
  ].join("\r\n");

  const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ raw: base64Url(mime) }),
    cache: "no-store",
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok || !json.id) throw new Error(String(json?.error?.message || "Gmail n'a pas accepté la candidature."));
  return { messageId: String(json.id), threadId: value(json.threadId) };
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authUser = await getAuthUser(request);
    if (!authUser) return NextResponse.json({ message: "Session requise." }, { status: 401 });
    const supabase = adminClient();
    const user = await ensureUser(supabase, authUser);
    const { id } = await params;
    const { data: application, error } = await supabase.from("Application").select("id,status,letterText,tailoredCvText,jobId,recruiterJobId,sourceType").eq("id", id).eq("userId", user.id).maybeSingle();
    if (error) throw new Error(error.message);
    if (!application) return NextResponse.json({ message: "Candidature introuvable." }, { status: 404 });
    const targetId = application.jobId || application.recruiterJobId;
    if (!targetId) return NextResponse.json({ message: "Offre liée introuvable." }, { status: 404 });
    const table = application.jobId ? "Job" : "RecruiterJob";
    const { data: offer, error: offerError } = await supabase.from(table).select("*").eq("id", targetId).maybeSingle();
    if (offerError) throw new Error(offerError.message);
    if (!offer) return NextResponse.json({ message: "L'offre n'est plus disponible." }, { status: 404 });
    const profile = (offer.applicationProfile && typeof offer.applicationProfile === "object" ? offer.applicationProfile : {}) as Record<string, unknown>;
    let unavailableReason: string | null = null;
    if (application.status === "USER_REVIEW" || application.status === "PREPARED") {
      try {
        await checkApplicationOffer(supabase, table, offer);
      } catch (error) {
        if (!(error instanceof ApplicationOfferError)) throw error;
        unavailableReason = error.message;
      }
    }
    const recipient = unavailableReason ? null : profileValue(profile, ["applicationEmail", "email", "recipientEmail", "recipient"]);
    const company = application.jobId && offer.companyId ? ((await supabase.from("Company").select("name").eq("id", offer.companyId).maybeSingle()).data?.name || "l'entreprise") : (offer.companyName || "l'entreprise");
    const subject = profileValue(profile, ["subject", "emailSubject"]) || `Candidature — ${String(offer.title || "Offre Jobly")}`;
    return NextResponse.json({
      application: { id: application.id, status: application.status, letterText: application.letterText, tailoredCvText: application.tailoredCvText },
      job: { title: offer.title, company, location: offer.location || null },
      channel: String(application.sourceType || "EMAIL"),
      recipient,
      unavailableReason,
      subject,
    });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Impossible de charger la candidature." }, { status: 500 });
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  let supabase: ReturnType<typeof adminClient> | null = null;
  let applicationId: string | null = null;
  let claimed = false;
  let emailSent = false;
  let previousStatus: "USER_REVIEW" | "PREPARED" = "USER_REVIEW";

  try {
    const authUser = await getAuthUser(request);
    if (!authUser) return NextResponse.json({ message: "Session requise." }, { status: 401 });
    supabase = adminClient();
    const user = await ensureUser(supabase, authUser);
    const { id } = await params;
    applicationId = id;
    const body = await request.json().catch(() => ({}));
    const candidateLetter = typeof body?.letterText === "string" && body.letterText.trim() ? body.letterText.trim().slice(0, 30000) : null;

    const { data: application, error: applicationError } = await supabase.from("Application").select("*").eq("id", id).eq("userId", user.id).maybeSingle();
    if (applicationError) throw new Error(applicationError.message);
    if (!application) return NextResponse.json({ message: "Candidature introuvable." }, { status: 404 });
    if (application.status === "SUBMITTED") return NextResponse.json({ submitted: true, application, alreadySubmitted: true });
    if (application.status === "SUBMITTING") return NextResponse.json({ message: "Cette candidature est déjà en cours d'envoi. Réessayez dans quelques instants.", submitting: true }, { status: 409 });
    if (application.status !== "USER_REVIEW" && application.status !== "PREPARED") return NextResponse.json({ message: "Cette candidature n'est pas prête à être envoyée." }, { status: 409 });
    previousStatus = application.status;

    const quota = await checkWeeklyApplicationQuota(supabase, user.id);
    if (!quota.allowed) return NextResponse.json({ message: quota.message || "Quota hebdomadaire atteint.", quota }, { status: 429 });

    const claimAt = new Date().toISOString();
    const { data: claimedApplication, error: claimError } = await supabase.from("Application").update({ status: "SUBMITTING", updatedAt: claimAt, ...(candidateLetter ? { letterText: candidateLetter } : {}) }).eq("id", id).eq("userId", user.id).in("status", ["USER_REVIEW", "PREPARED"]).select("*").maybeSingle();
    if (claimError) throw new Error(claimError.message);
    if (!claimedApplication) return NextResponse.json({ message: "Cette candidature est déjà en cours d'envoi ou a été envoyée.", submitting: true }, { status: 409 });
    claimed = true;

    const targetId = claimedApplication.jobId || claimedApplication.recruiterJobId;
    const table = claimedApplication.jobId ? "Job" : "RecruiterJob";
    if (!targetId) throw new Error("Cible de candidature manquante.");
    const { data: offer, error: offerError } = await supabase.from(table).select("*").eq("id", targetId).maybeSingle();
    if (offerError) throw new Error(offerError.message);
    await checkApplicationOffer(supabase, table, offer);

    const applicationProfile = (offer.applicationProfile && typeof offer.applicationProfile === "object" ? offer.applicationProfile : {}) as Record<string, unknown>;
    const requestedChannel = String(claimedApplication.sourceType || "").toUpperCase();
    if (requestedChannel !== "EMAIL") throw new Error("Ce canal de candidature n'est pas encore automatisable.");
    if (!String(claimedApplication.tailoredCvText || "").trim() || String(claimedApplication.tailoredCvText).trim() === "CV non disponible.") {
      throw new Error("Votre CV/profil professionnel est incomplet. Complétez-le avant l'envoi.");
    }

    const recipient = profileValue(applicationProfile, ["applicationEmail", "email", "recipientEmail", "recipient"]);
    if (body?.expectedRecipient!==undefined && body.expectedRecipient!==recipient) throw new ApplicationOfferError("Le destinataire a changé. Relisez votre candidature.", 409);
    if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) throw new Error("L'offre ne fournit pas d'adresse email de candidature vérifiable.");

    const { data: gmail, error: gmailError } = await supabase.from("CandidateGmailConnection").select("*").eq("userId", user.id).maybeSingle();
    if (gmailError) throw new Error(gmailError.message);
    if (!gmail?.encryptedAccessToken && !gmail?.encryptedRefreshToken) throw new Error("Connectez votre Gmail avant d'envoyer la candidature.");

    let accessToken = gmail.encryptedAccessToken ? decryptToken(gmail.encryptedAccessToken) : "";
    const expiresAt = gmail.accessTokenExpiresAt ? new Date(gmail.accessTokenExpiresAt).getTime() : 0;
    if (!accessToken || expiresAt < Date.now() + 60_000) {
      if (!gmail.encryptedRefreshToken) throw new Error("La connexion Gmail doit être réautorisée.");
      const refreshed = await refreshGoogleAccessToken(decryptToken(gmail.encryptedRefreshToken));
      accessToken = refreshed.accessToken;
      await supabase.from("CandidateGmailConnection").update({ encryptedAccessToken: encryptToken(accessToken), accessTokenExpiresAt: new Date(Date.now() + refreshed.expiresIn * 1000).toISOString(), updatedAt: new Date().toISOString() }).eq("userId", user.id);
    }

    const subject = profileValue(applicationProfile, ["subject", "emailSubject"]) || `Candidature — ${String(offer.title || "Offre Jobly")}`;
    const emailBody = candidateLetter || claimedApplication.letterText || `Bonjour,\n\nVeuillez trouver ci-joint ma candidature au poste de ${String(offer.title || "")} .\n\nCordialement,\n${String(user.displayName || user.firstName || "Candidat")}`;
    const filename = `CV-${String(offer.title || "Jobly").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").slice(0, 70) || "Jobly"}.pdf`;
    const cvPdf = await renderCvPdf(String(claimedApplication.tailoredCvText || "CV non disponible."));
    // A publication or its destination can change during token refresh or PDF rendering.
    const latest = await supabase.from(table).select("*").eq("id", targetId).maybeSingle();
    if (latest.error) throw new Error("Impossible de vérifier l'offre avant envoi.");
    await checkApplicationOffer(supabase, table, latest.data);
    const currentProfile = latest.data.applicationProfile || {};
    const latestRecipient = profileValue(currentProfile, ["applicationEmail", "email", "recipientEmail", "recipient"]);
    if (latestRecipient !== recipient || latest.data.title !== offer.title ||
        profileValue(currentProfile, ["subject", "emailSubject"]) !== profileValue(applicationProfile, ["subject", "emailSubject"])) {
      throw new ApplicationOfferError("L'offre a changé. Relisez votre candidature.", 409);
    }
    const sent = await sendGmail(accessToken, gmail.googleEmail, recipient, gmail.googleEmail, subject, emailBody, cvPdf, filename);
    emailSent = true;

    const submittedAt = new Date().toISOString();
    const { data: updated, error: updateError } = await supabase.from("Application").update({ status: "SUBMITTED", submittedAt, sourceMessageId: sent.messageId, sourceThreadId: sent.threadId, sourceEmail: recipient, sourceFilename: filename, updatedAt: submittedAt }).eq("id", id).eq("userId", user.id).eq("status", "SUBMITTING").select("*").maybeSingle();
    if (updateError || !updated) {
      return NextResponse.json({ message: "La candidature a bien été envoyée par Gmail, mais sa preuve est encore en cours d'enregistrement.", submitted: true, pendingProof: true, messageId: sent.messageId }, { status: 202 });
    }
    return NextResponse.json({ submitted: true, application: updated, proof: { provider: "GMAIL", messageId: sent.messageId, threadId: sent.threadId, from: gmail.googleEmail, to: recipient } });
  } catch (error) {
    if (claimed && !emailSent && supabase && applicationId) {
      await supabase.from("Application").update({ status: previousStatus, updatedAt: new Date().toISOString() }).eq("id", applicationId).eq("status", "SUBMITTING");
    }
    if (error instanceof ApplicationOfferError) return NextResponse.json({ message: error.message }, { status: error.status });
    return NextResponse.json({ message: error instanceof Error ? error.message : "Impossible d'envoyer la candidature." }, { status: 500 });
  }
}
