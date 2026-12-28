import {resolveEffectivePublicationDate} from "../_shared/job-freshness.ts";
import {resolveCountryCode,vacancyLocality} from "../job-harvest-process/processor-logic.ts";
import {extractSourceDeadline} from "./date-extraction.ts";

type Input = {location?:string|null;description?:string|null;published?:string|null;deadline?:string|null;url:string};
type Prior = {sourcePublishedAt?:string|null;createdAt:string;deadline?:string|null;countryCode?:string|null;isActive:boolean};
function utc(value:string|null|undefined):string|null{
  if(!value)return null;
  const date=new Date(value);
  return Number.isFinite(date.getTime())?date.toISOString():null;
}

export function publicationDecision(item:Input,source:string,market:string,now:string,prior?:Prior|null){
  if(prior && prior.isActive!==true)return {reason:"INACTIVE_REVIEW"} as const;
  const location=item.location?.trim()||vacancyLocality(item.description,market);
  const country=resolveCountryCode(market,location);
  if(country.conflict || (prior?.countryCode && country.countryCode && prior.countryCode!==country.countryCode))
    return {reason:"MARKET_CONFLICT"} as const;
  // Never convert the crawler loop's country into job location evidence.
  const countryCode=country.evidence==="LOCATION"?country.countryCode:prior?.countryCode??null;
  if(!countryCode)return {reason:"LOCATION_REVIEW"} as const;
  const rawDeadline=item.deadline||extractSourceDeadline(item.description??"",item.url,source);
  const incoming=utc(item.published),old=utc(prior?.sourcePublishedAt);
  if((item.published && !incoming)||(rawDeadline && !utc(rawDeadline)))return {reason:"INVALID_DATE"} as const;
  if(old && incoming && old!==incoming)return {reason:"PUBLICATION_CHANGED"} as const;
  const sourcePublishedAt=old||incoming;
  const deadline=utc(rawDeadline)||utc(prior?.deadline);
  if(prior?.deadline && utc(prior.deadline) && deadline && deadline>utc(prior.deadline)!)
      return {reason:"DEADLINE_EXTENSION_REVIEW"} as const;
  const result=resolveEffectivePublicationDate({sourcePublishedAt,firstHarvestAt:null,createdAt:prior?.createdAt??now,deadline,now});
  if(!result.visible)return {reason:result.rejectionCode||"NOT_VISIBLE"} as const;
  return {reason:null,location,countryCode,sourcePublishedAt,deadline} as const;
}
