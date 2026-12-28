import { resolveEffectivePublicationDate } from "../_shared/job-freshness.ts";
import { extractApplicationContact, resolveSourceDisplayModel } from "../_shared/application-contact.ts";
import { resolveApplicationReadiness } from "../_shared/application-readiness.ts";

import { storeCapture } from "./recapture.mjs";

const COUNTRY_CODES = new Set(["AO","BF","BI","BJ","BW","CD","CF","CG","CI","CM","CV","DJ","DZ","EG","ER","ET","GA","GH","GM","GN","GQ","GW","KE","KM","LR","LS","LY","MA","MG","ML","MR","MU","MW","MZ","NA","NE","NG","RW","SC","SD","SL","SN","SO","SS","ST","SZ","TD","TG","TN","TZ","UG","ZA","ZM","ZW"]);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

const asDate = (value: unknown): string | null => {
  if (!value) return null;
  const date = new Date(String(value));
  return Number.isFinite(date.getTime()) ? date.toISOString() : null;
};

export async function ingestHarvestItems(admin: any, items: any[]): Promise<Response> {
    if (!items.length) return json({ insertedOrRefreshed: 0, skipped: 0, expired: 0 });
    if (items.length > 500) return json({ message: "Batch exceeds 500 items" }, 413);
    const now = new Date();
    const nowIso = now.toISOString();
    const rows = [];
    let skipped = 0;
    let expired = 0;

    for (const item of items) {
      const sourceKey = String(item?.sourceKey ?? "").trim();
      const sourceUrl = String(item?.url ?? "").trim();
      const title = String(item?.title ?? "").trim();
      const countryCode = String(item?.countryCode ?? "").trim().toUpperCase();
      const publishedAt = asDate(item?.published);
      const deadline = asDate(item?.deadline);
      const applicationContact = extractApplicationContact(
        String(item?.title ?? "") + "\\n" + String(item?.description ?? ""),
        item?.applicationEmail,
        item?.applicationPhone,
      );
      const applicationReadiness = resolveApplicationReadiness({
        email: applicationContact.email,
        phone: applicationContact.phone,
        applicationUrl: item?.applicationUrl ?? item?.applyUrl,
      });
      const displayModel = String(item?.displayModel ?? "").trim() ||
        resolveSourceDisplayModel(
          sourceKey,
          String(item?.sourceType ?? "national"),
          String(item?.sourceCaptureMode ?? "http"),
          Boolean(item?.renderRequired),
        );

      let validUrl = false;
      try {
        const parsed = new URL(sourceUrl);
        validUrl = (parsed.protocol === "https:" || parsed.protocol === "http:") && !parsed.password && !parsed.username;
      } catch {
        validUrl = false;
      }

      if ((item?.deadline && !deadline) || (item?.published && !publishedAt) ||
          (item?.publicationDateEstimated===true && item?.discoveredAt && !asDate(item.discoveredAt)) ||
          !sourceKey || !validUrl || !title || !COUNTRY_CODES.has(countryCode)) {
        skipped++;
        continue;
      }

      const publicationDateEstimated = item?.publicationDateEstimated === true;
      const firstHarvestAt = publicationDateEstimated
        ? asDate(item?.discoveredAt) ?? nowIso
        : nowIso;
      const freshness = resolveEffectivePublicationDate({
        sourcePublishedAt: publicationDateEstimated ? null : publishedAt,
        firstHarvestAt,
        createdAt: null,
        deadline,
        now: nowIso,
      });

      if (!freshness.visible) {
        if (freshness.expiredByDeadline || freshness.expiredByFreshness) expired++;
        else skipped++;
        continue;
      }

      const payload = {
        ...item,
        published: freshness.effectivePublishedAt,
        discoveredAt: firstHarvestAt,
        publicationDateEstimated: freshness.publicationDateEstimated,
        publicationDateSource: freshness.publicationDateSource,
      };

      rows.push({
        sourceKey,
        externalId: sourceUrl,
        sourceUrl,
        title: title.slice(0, 500),
        company: item.company ? String(item.company).slice(0, 300) : null,
        location: item.location ? String(item.location).slice(0, 300) : null,
        description: item.description ? String(item.description).slice(0, 30000) : null,
        deadline,
        publishedAt: freshness.effectivePublishedAt,
        applicationProfile: {
          countryCode,
          opportunityType: item.opportunityType ?? null,
          applicationEmail: applicationContact.email,
          applicationPhone: applicationContact.phone,
          applicationReady: applicationReadiness.applicationReady,
          applicationAvailability: applicationReadiness.applicationAvailability,
          applicationUrl: applicationReadiness.applicationUrl,
          publicationDateEstimated: freshness.publicationDateEstimated,
          publicationDateSource: freshness.publicationDateSource,
          displayModel,
          sourceType: item.sourceType ?? "national",
        },
        payload: {
          ...payload,
          applicationEmail: applicationContact.email,
          applicationPhone: applicationContact.phone,
          displayModel,
        },
        captureMode: item.sourceCaptureMode ?? "shadow-crawl",
        status: "PENDING",
        discoveredAt: firstHarvestAt,
        updatedAt: nowIso,
      });
    }

    if (!rows.length) return json({
      insertedOrRefreshed: 0, skipped, expired,
      countryCodes: [], estimatedDateCandidates: 0,
    });

    // Collapse repeated keys inside a batch before issuing bounded reads.
    const distinct = new Map(rows.map(row => [JSON.stringify([row.sourceKey,row.sourceUrl]),row] as const));
    const unique = [...distinct.values()];
    skipped += rows.length - unique.length;
    let unchanged = 0, review = 0, concurrent = 0, insertedOrRefreshed = 0;
    const queue = unique.values();
    try {
      await Promise.all(Array.from({length: Math.min(8,unique.length)},async()=>{
        for(const row of queue){
          const outcome = await storeCapture(admin,row);
          if(outcome==="same") unchanged++;
          else if(outcome==="review") review++;
          else if(outcome==="busy") concurrent++;
          else insertedOrRefreshed++;
        }
      }));
    } catch {
      return json({message:"CAPTURE_STORAGE_FAILED"},500);
    }

    return json({
      insertedOrRefreshed, unchanged, review, concurrent, skipped, expired,
      estimatedDateCandidates: unique.filter(x => x.applicationProfile.publicationDateEstimated === true).length,
      countryCodes: [...new Set(unique.map(x => x.applicationProfile.countryCode))],
    });
}
