import {NextRequest,NextResponse} from "next/server";
import {adminClient,getAuthUser} from "@/lib/server-auth";
import {referralUrl} from "@/lib/site";
import {readNativeCommissionLedger,COMMISSION_MAX_PAGE,COMMISSION_PAGE_SIZE} from "@/lib/native-partner-commission-ledger";

export const dynamic="force-dynamic";
const reply=(body:Record<string,unknown>,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});

// B6 projection only: do not provision a User or Partner from this read.
// Preserve multi-profile ownership; navigation is not an authorization grant.
export async function GET(request:NextRequest){
 try{
  const auth=await getAuthUser(request);
  if(!auth)return reply({message:"Session requise."},401);
  const db=adminClient();
  const actor=await db.from("User").select("id").eq("authUserId",auth.id).maybeSingle();
  if(actor.error)throw Error("IDENTITY_LOOKUP");
  if(!actor.data?.id)return reply({message:"Profil partenaire requis."},403);
  const partner=await db.from("Partner").select("id,referralCode,kycStatus").eq("userId",actor.data.id).maybeSingle();
  if(partner.error)throw Error("PARTNER_LOOKUP");
  if(!partner.data)return reply({message:"Profil partenaire requis."},403);
  const code=partner.data.referralCode;
  const view=request.nextUrl.searchParams.get("view");
  if(view!==null){
   if(!["/partner","/partner/payment","/partner/profile","/partner/settings","/partner/onboarding","/partner/kyc"].includes(view))return reply({message:"Vue invalide."},400);
   const owned=await db.from("Partner").select("id,kycStatus,payoutProvider,partnerType").eq("userId",actor.data.id).maybeSingle();
   if(owned.error||!owned.data)throw Error("PARTNER_LOOKUP");
   const profile=owned.data;
   const review=await db.from("PartnerKyc").select("status").eq("partnerId",profile.id).maybeSingle();
   if(review.error)throw Error("KYC_LOOKUP");
   const kyc=review.data?.status==="SUBMITTED"?"SUBMITTED":typeof profile.kycStatus==="string"?profile.kycStatus:"UNAVAILABLE";
   if(view==="/partner/onboarding"||view==="/partner/kyc"){
    if(profile.partnerType&&profile.partnerType!=="BRAND_AMBASSADOR")return reply({message:"Parcours réservé aux Brand Ambassadors."},403);
    return reply({route:view,kyc,termsVersion:"BA-2026.09",canSubmit:!["SUBMITTED","VERIFIED"].includes(kyc)});
   }
   const payout=["ORANGE_MONEY","MTN_MOMO"].includes(profile.payoutProvider)?profile.payoutProvider:null;
   if(view==="/partner/settings")return reply({route:view,kyc,payout});
   let payoutDetails:{provider:string|null;phone:string|null}|undefined;
   if(view==="/partner/profile"||view==="/partner/payment"){
    const details=await db.from("Partner").select("payoutProvider,payoutPhone").eq("id",profile.id).eq("userId",actor.data.id).maybeSingle();
    if(details.error||!details.data)throw Error("PAYOUT_LOOKUP");
    const provider=typeof details.data.payoutProvider==="string"&&["ORANGE_MONEY","MTN_MOMO"].includes(details.data.payoutProvider)?details.data.payoutProvider:null;
    const phone=typeof details.data.payoutPhone==="string"?details.data.payoutPhone:null;
    if(phone!==null&&(phone.length>30||/[^+0-9 -]/.test(phone)))throw Error("PAYOUT_FORMAT");
    payoutDetails={provider,phone};
   }
   if(view==="/partner/profile")return reply({route:view,kyc,payout,payoutDetails,code:typeof code==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(code)?code:null});
   const rawPage=view==="/partner/payment"?(request.nextUrl.searchParams.get("page")??"1"):"1";
   if(!/^[1-9][0-9]{0,2}$/.test(rawPage)||Number(rawPage)>COMMISSION_MAX_PAGE)return reply({message:"Page invalide."},400);
   const page=Number(rawPage);
   const ledger=await readNativeCommissionLedger(async(start,end)=>await db.from("Commission").select("id,event,createdAt,status,amount,currency",{count:"exact"}).eq("partnerId",profile.id).order("createdAt",{ascending:false}).order("id",{ascending:false}).range(start,end),page);
   const {totals,history,total,hasPrevious,hasNext}=ledger;
   if(view==="/partner/payment"){
    if(page>Math.max(1,Math.ceil(total/COMMISSION_PAGE_SIZE)))return reply({message:"Page indisponible."},404);
    return reply({route:view,kyc,payout,totals,payoutDetails,history,page,hasPrevious,hasNext});
   }
   return reply({route:view,kyc,payout,totals});
  }
  if(typeof code!=="string"||!/^[A-Za-z0-9_-]{1,128}$/.test(code))throw Error("REFERRAL_CODE");
  const link=referralUrl(code);
  const url=new URL(link);
  if(url.protocol!=="https:"||url.username||url.password||url.hash||url.pathname!=="/join"||url.search!=="?ref="+encodeURIComponent(code)||link.length>512)throw Error("REFERRAL_URL");
  const review=await db.from("PartnerKyc").select("status").eq("partnerId",partner.data.id).maybeSingle();
  if(review.error)throw Error("KYC_LOOKUP");
  const rawKyc=review.data?.status==="SUBMITTED"?"SUBMITTED":partner.data.kycStatus;
  const referralKyc=typeof rawKyc==="string"&&["PENDING","SUBMITTED","VERIFIED","REJECTED"].includes(rawKyc)?rawKyc:"UNAVAILABLE";
  return reply({route:"/partner/referral",code,link,referralKyc,scanAvailable:false});
 }catch{return reply({message:"Parrainage momentanément indisponible."},503);}
}
