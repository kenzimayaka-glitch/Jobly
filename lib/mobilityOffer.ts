// The preflight and submission use the same accepted recruiter-offer predicate.
import type { adminClient } from "./mobilityB4Server";
export const ACCEPTED_OFFER_STATUSES = new Set(["ACCEPTED", "ACCEPTED_BY_TALENT", "APPROVED", "VALIDATED"]);
export function acceptedMobilityOffer<T extends {status?:unknown;salaryProposed?:unknown}>(offers: T[]): T | null {
  const offer=offers.find(item=>ACCEPTED_OFFER_STATUSES.has(String(item.status||"").toUpperCase()));
  return offer && Number.isFinite(Number(offer.salaryProposed)) && Number(offer.salaryProposed)>0 ? offer : null;
}
export async function readAcceptedMobilityOffer(db:ReturnType<typeof adminClient>,applicationId:string){
  const {data,error}=await db.from("RecruitmentOffer")
    .select("id,applicationId,status,salaryProposed,salaryCurrency,serviceDate,recruitmentId")
    .eq("applicationId",applicationId).order("createdAt",{ascending:false}).limit(10);
  if(error)throw new Error("RECRUITER_OFFER_LOOKUP_FAILED: "+error.message);
  return acceptedMobilityOffer(data||[]);
}
