// The capture is a work item, not a heartbeat. A crawl must not "refresh"
// the discovery clock or reopen a terminal decision just because it saw a URL.
const fields = [
  "sourceKey","sourceUrl","title","company","location","description","deadline","captureMode","contractType","remoteMode"
];
const metadata = [
  "countryCode","opportunityType","applicationEmail","applicationPhone","applicationUrl",
  "publicationDateEstimated","publicationDateSource","displayModel","sourceType"
];
const extra = [
  "countryCode","opportunityType","companyWebsite","website","logoUrl","applyUrl","email","phone","sourceName","source",
  "renderRequired","language","languageOriginal","remoteMode","minExperienceYears",
  "minimumExperienceYears","experienceYears","salaryMin","salaryMax","contractType",
  "salaryCurrency","skills","tags","languageRequirements"
];
function instant(s) {return s==null ? null : new Date(s).toISOString();}
function select(record,names){return names.map(key=>record?.[key]??null);}
function input(row){
  return JSON.stringify([
    select({...row,deadline:instant(row.deadline)},fields),
    row.applicationProfile?.publicationDateEstimated===true ? null : instant(row.publishedAt),
    select(row.applicationProfile,metadata),select(row.payload,extra)
  ]);
}
export function recaptureDecision(old,next){
  if(!old)return "new";
  if(old.status==="PROCESSING")return "busy";
  if(input(old)===input(next))return "same";
  // The correction is prospective. Never bypass quarantine, exhaustion or
  // expiry. Failed rows retain their original retry budget and diagnostics.
  if(old.status!=="PROCESSED" && !(old.status==="PENDING" && old.attempts===0))return "review";
  if(!old.updatedAt || !old.discoveredAt || old.externalId!==next.externalId)return "review";
  if(!old.applicationProfile?.publicationDateEstimated && next.applicationProfile?.publicationDateEstimated)return "review";
  return "change";
}

export async function storeCapture(db,next){
  const table=()=>db.from("JobHarvestCapture");
  const {data:old,error}=await table().select("id,sourceKey,sourceUrl,externalId,title,company,location,description,contractType,remoteMode,deadline,captureMode,applicationProfile,payload,publishedAt,discoveredAt,updatedAt,status,attempts")
    .eq("sourceKey",next.sourceKey).eq("sourceUrl",next.sourceUrl).maybeSingle();
  if(error)throw Error("CAPTURE_LOOKUP_FAILED");
  const decision=recaptureDecision(old,next);
  if(decision==="new"){
    const result=await table().insert(next);
    if(result.error?.code==="23505")return "busy";
    if(result.error)throw Error("CAPTURE_INSERT_FAILED");
    return "new";
  }
  if(decision!=="change")return decision;
  const patch={...next,discoveredAt:old.discoveredAt,attempts:0,processedAt:null,lastError:null,
    payload:{...next.payload,discoveredAt:old.discoveredAt}};
  if(next.applicationProfile?.publicationDateEstimated){
    // No new lease on recapture. Keep the oldest known effective timestamp.
    const earliest=[old.discoveredAt,old.publishedAt,next.publishedAt].filter(Boolean).map(instant).sort()[0];
    patch.publishedAt=earliest;
    patch.discoveredAt=earliest;
    patch.payload.published=earliest;
    patch.payload.discoveredAt=earliest;
  }
  const result=await table().update(patch).eq("id",old.id).eq("status",old.status)
    .eq("attempts",old.attempts).eq("updatedAt",old.updatedAt).select("id").maybeSingle();
  if(result.error)throw Error("CAPTURE_COMPARE_AND_SET_FAILED");
  return result.data?"change":"busy";
}
