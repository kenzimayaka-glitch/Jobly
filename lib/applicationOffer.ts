import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveEffectivePublicationDate } from "../supabase/functions/_shared/job-freshness";

export class ApplicationOfferError extends Error {
  readonly status: 409 | 410 | 422;

  constructor(message: string, status: 409 | 410 | 422 = 410) {
    super(message);
    this.status = status;
  }
}

type Offer = {
  id: string;
  isActive?: boolean;
  status?: string;
  applicationReady: boolean;
  createdAt: string;
  sourcePublishedAt?: string | null;
  deadline?: string | null;
};

// Follow the job detail page, including the earliest capture for estimated dates.
// An explicit deadline may shorten the visibility window, never extend it.
export async function checkApplicationOffer(db: SupabaseClient, table: "Job" | "RecruiterJob", offer: Offer | null) {
  const discovery = table === "Job";
  if (!offer || (discovery ? offer.isActive !== true : offer.status !== "published")) {
    throw new ApplicationOfferError("Cette offre n'est plus publiée.");
  }
  const sourcePublishedAt = discovery ? offer.sourcePublishedAt || null : offer.createdAt;
  const deadline = discovery ? offer.deadline ?? null : null;
  if (deadline !== null && !Number.isFinite(Date.parse(deadline))) {
    throw new ApplicationOfferError("La date limite de candidature est invalide.");
  }
  let firstHarvestAt: string | null = null;
  if (discovery && !sourcePublishedAt) {
    const capture = await db.from("JobHarvestCapture").select("discoveredAt")
      .eq("jobId", offer.id).order("discoveredAt", { ascending: true }).limit(1).maybeSingle();
    if (capture.error) throw new Error("Impossible de confirmer la date de publication.");
    firstHarvestAt = capture.data?.discoveredAt || null;
  }
  const freshness = resolveEffectivePublicationDate({
    sourcePublishedAt, firstHarvestAt, createdAt: offer.createdAt, deadline,
  });
  if (!freshness.visible) {
    throw new ApplicationOfferError(freshness.expiredByDeadline
      ? "La date limite de candidature est dépassée."
      : "Cette offre n'est plus diffusée par Jobly.");
  }
  if (offer.applicationReady !== true) {
    throw new ApplicationOfferError("Cette offre n'accepte pas de candidature pour le moment.", 422);
  }
}
