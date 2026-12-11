import {NextRequest,NextResponse} from "next/server";
import {adminClient,getAuthUser} from "@/lib/server-auth";
import {referralUrl} from "@/lib/site";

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
   const commissions=await db.from("Commission").select("id,event,createdAt,status,amount,currency",{count:"exact"}).eq("partnerId",profile.id).order("createdAt",{ascending:false}).order("id",{ascending:false}).limit(1001);
   if(commissions.error||!Array.isArray(commissions.data)||commissions.data.length>1000||commissions.count!==commissions.data.length)throw Error("COMMISSION_LOOKUP");
   const totals={payable:0,paid:0,pending:0};
   for(const c of commissions.data){
    if(c.currency!=="XAF"||typeof c.amount!=="number"||!Number.isFinite(c.amount)||c.amount<0)throw Error("COMMISSION_AMOUNT");
    if(c.status==="PAID")totals.paid+=c.amount;
    else if(c.status==="PAYABLE"||c.status==="PAYMENT_EXECUTED")totals.payable+=c.amount;
    else totals.pending+=c.amount;
   }
   if(Object.values(totals).some(v=>!Number.isFinite(v)||v>Number.MAX_SAFE_INTEGER))throw Error("COMMISSION_TOTAL");
   if(view==="/partner/payment"){
    const rawPage=request.nextUrl.searchParams.get("page")??"1";
    if(!/^[1-9][0-9]?$/.test(rawPage)||Number(rawPage)>20)return reply({message:"Page invalide."},400);
    const page=Number(rawPage),size=50,total=commissions.data.length;
    if(page>Math.max(1,Math.ceil(total/size)))return reply({message:"Page indisponible."},404);
    const history=commissions.data.slice((page-1)*size,page*size).map(c=>{
     if(typeof c.id!=="string"||!/^[A-Za-z0-9_-]{1,140}$/.test(c.id)||typeof c.event!=="string"||typeof c.createdAt!=="string"||!Number.isFinite(Date.parse(c.createdAt))||typeof c.status!=="string"||!/^[A-Z_]{1,40}$/.test(c.status))throw Error("COMMISSION_HISTORY");
     return {id:c.id,event:c.event,createdAt:c.createdAt,status:c.status,amount:c.amount,currency:c.currency};
    });
    return reply({route:view,kyc,payout,totals,payoutDetails,history,page,hasPrevious:page>1,hasNext:page*size<total});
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
