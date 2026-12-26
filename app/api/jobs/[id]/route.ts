import { NextRequest, NextResponse } from "next/server";
import { getActivePlanCode, isTestUnlimited } from "../../../../lib/entitlements";
import { getEntitlements } from "../../../../lib/billingCatalog";
import { adminClient, getAuthUser, newId } from "../../../../lib/server-auth";
import { resolveApplicationContact } from "../../../../lib/applicationEngine";
import { cleanCompanyName, cleanJobDescription, cleanJobTitle, extractCompanyNameFromDescription, parseJobDetailSections } from "../../../../lib/jobContent";
import { normalizeJobContent, normalizeJobIdentity } from "../../../../lib/jobNormalizer";
import { enforceApiRateLimit } from "../../../../lib/server-security";
import { resolveEffectivePublicationDate } from "../../../../supabase/functions/_shared/job-freshness";

function companyDomain(website:string|null|undefined):string|null { if(!website) return null; try { const raw=website.startsWith("http")?website:`https://${website}`; return new URL(raw).hostname.toLowerCase().replace(/^www\\./,"") || null; } catch { return null; } }

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: Context) {
  try {
    const { id } = await context.params;
    const source = new URL(request.url).searchParams.get("source");
    if (!id || (source !== "discovery" && source !== "recruiter")) {
      return NextResponse.json({ message: "Offre invalide." }, { status: 400 });
    }
    const supabase = adminClient();
    const rateLimitResponse = await enforceApiRateLimit(request, supabase, {
      scope: "job-detail",
      ipWindows: [{ limit: 90, windowSeconds: 60 }, { limit: 600, windowSeconds: 3600 }],
      requireIp: true,
    });
    if (rateLimitResponse) return rateLimitResponse;
    if (source === "discovery") {
      const { data, error } = await supabase.from("Job")
        .select("id,title,description,location,contractType,remoteMode,minExperienceYears,salaryMin,salaryMax,salaryCurrency,deadline,createdAt,sourcePublishedAt,sourceUrl,source,applicationReady,applicationProfile,tags,aiSector,normalizedContent,company:Company(name,logoUrl,website,description)")
        .eq("id", id).eq("isActive", true).maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) return NextResponse.json({ message: "Offre introuvable ou inactive." }, { status: 404 });
      const harvestResult = data.sourcePublishedAt
        ? { data: null, error: null }
        : await supabase.from("JobHarvestCapture").select("discoveredAt")
          .eq("jobId", id).order("discoveredAt", { ascending: true }).limit(1).maybeSingle();
      if (harvestResult.error) throw new Error(harvestResult.error.message);
      const freshness = resolveEffectivePublicationDate({
        sourcePublishedAt: data.sourcePublishedAt || null,
        firstHarvestAt: harvestResult.data?.discoveredAt || null,
        createdAt: data.createdAt,
        deadline: data.deadline,
      });
      if (!freshness.effectivePublishedAt || !freshness.expiresAt || freshness.publishedInFuture) {
        return NextResponse.json({ message: "Date de publication invalide." }, { status: 404 });
      }
      const platformExpiration = new Date(freshness.expiresAt);
      const platformExpired = freshness.expiredByFreshness;
      // An offer with no explicit deadline disappears after two months.
      // An offer with an explicit deadline remains accessible as an archive
      // after two months, but is clearly marked EXPIRED.
      if (platformExpired && !data.deadline) {
        return NextResponse.json({ message: "Offre expirée." }, { status: 404 });
      }
      const company = Array.isArray(data.company) ? data.company[0] : data.company;
      const normalizedContent = (data as any).normalizedContent || null;
      const structuredDescription = Array.isArray(normalizedContent?.description) ? normalizedContent.description.join("\n\n") : "";
      const normalized = normalizeJobIdentity({ title: normalizedContent?.title || data.title, companyName: normalizedContent?.company || company?.name, description: structuredDescription || data.description });
      const canonicalContent = normalizedContent || normalizeJobContent({ title: data.title, companyName: company?.name, description: data.description, location: data.location, contractType: data.contractType, remoteMode: data.remoteMode, salaryMin: data.salaryMin, salaryMax: data.salaryMax, salaryCurrency: data.salaryCurrency, deadline: data.deadline, source: data.source, sourceUrl: data.sourceUrl });
      const canonicalApplicationText = Array.isArray(canonicalContent?.application) ? canonicalContent.application.join("\n") : "";
      const cleanedTitle = normalized.title; const cleanedDescription = normalized.description; const cleanedCompanyName = normalized.companyName; const contacts = resolveApplicationContact((data.applicationProfile || {}) as Record<string, unknown>, canonicalApplicationText);
      const applicationProfile = { ...(data.applicationProfile || {}), ...(contacts.email ? { applicationEmail: contacts.email } : {}), ...(contacts.phone ? { applicationPhone: contacts.phone } : {}) };
      const parsedSections = normalizedContent && Object.values(normalizedContent).some((v:any)=>Array.isArray(v)&&v.length) ? { description: normalizedContent.description||[], missions: normalizedContent.missions||[], profile: normalizedContent.profile||[], education: normalizedContent.education||[], experience: normalizedContent.experience||[], skills: normalizedContent.skills||[], qualities: normalizedContent.qualities||[], benefits: normalizedContent.benefits||[], application: normalizedContent.application||[] } : parseJobDetailSections(cleanedDescription || data.description, cleanedTitle);
      const detailSections = Object.values(parsedSections).some((items) => Array.isArray(items) && items.length)
        ? parsedSections
        : (String(data.description || "").trim() ? { ...parsedSections, description: [String(data.description).trim()] } : parsedSections);
      const publishedAt = freshness.effectivePublishedAt;
      const expirationAt = platformExpiration.toISOString();
      const deadlineExpired = freshness.expiredByDeadline;
      const expired = platformExpired || deadlineExpired;
      const notification = expired ? {
        type: "JOB_EXPIRED",
        title: "Offre expirée",
        message: "Cette offre a dépassé sa période de visibilité sur Jobly et ne doit plus être utilisée pour candidater.",
        action: "VIEW_OTHER_OFFERS",
      } : null;
      return NextResponse.json({ source, notification, job: { ...data, title: cleanedTitle, description: cleanedDescription, publishedAt, expirationAt, platformExpired, publicationDateEstimated: freshness.publicationDateEstimated, publicationDateSource: freshness.publicationDateSource, deadlineExpired, offerStatus: expired ? "EXPIRED" : "ACTIVE", applicationReady: expired ? false : data.applicationReady, applicationProfile, company: company ? { ...company, name: cleanedCompanyName, domain: companyDomain(company.website) } : (cleanedCompanyName ? { name: cleanedCompanyName, logoUrl: null, website: null, description: null, domain: null } : null),
          displayTitle: cleanedTitle,
          displayCompanyName: cleanedCompanyName,
          detailSections } });
    }
    const { data, error } = await supabase.from("RecruiterJob")
      .select("id,title,description,location,contract,remoteMode,minExperienceYears,salary,sector,tags,createdAt,companyName,sourceUrl,sourcePlatform,applicationReady,applicationProfile")
      .eq("id", id).eq("status", "published").maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return NextResponse.json({ message: "Offre introuvable ou non publiée." }, { status: 404 });
    const freshness = resolveEffectivePublicationDate({
      sourcePublishedAt: data.createdAt, firstHarvestAt: null, createdAt: data.createdAt, deadline: null,
    });
    if (!freshness.visible) {
      return NextResponse.json({ message: "Offre expirée." }, { status: 404 });
    }
    const normalized = normalizeJobIdentity({ title: data.title, companyName: data.companyName, description: data.description });
    const cleanedTitle = normalized.title; const cleanedDescription = normalized.description; const cleanedCompanyName = normalized.companyName; const contacts = resolveApplicationContact((data.applicationProfile || {}) as Record<string, unknown>, cleanedDescription);
    const applicationProfile = { ...(data.applicationProfile || {}), ...(contacts.email ? { applicationEmail: contacts.email } : {}), ...(contacts.phone ? { applicationPhone: contacts.phone } : {}) };
    const parsedSections = parseJobDetailSections(cleanedDescription || data.description, cleanedTitle);
    const detailSections = Object.values(parsedSections).some((items) => Array.isArray(items) && items.length)
      ? parsedSections
      : (String(data.description || "").trim() ? { ...parsedSections, description: [String(data.description).trim()] } : parsedSections);
    return NextResponse.json({ source, job: { ...data, title: cleanedTitle, description: cleanedDescription, companyName: cleanedCompanyName, displayTitle: cleanedTitle, displayCompanyName: cleanedCompanyName,
          detailSections, applicationProfile } });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Impossible de charger l'offre." }, { status: 500 });
  }
}

// Isolated QA adapter. No implicit submission from the GET handler.
export async function POST(request: NextRequest, context: Context) {
  const reply = (state:string,status:number) => NextResponse.json({state},{status,headers:{"Cache-Control":"private, no-store"}});
  const offerEnabled=process.env.VERCEL_ENV==="production"
      ? process.env.JOBLY_NATIVE_OFFERS_ENABLED==="true" &&
        process.env.NEXT_PUBLIC_SUPABASE_URL==="https://mpoyaegtwtmhookdzqdy.supabase.co"
      : process.env.JOBLY_ANDROID_OFFER_QA==="enabled" &&
        process.env.NEXT_PUBLIC_SUPABASE_URL==="https://ofqqrryamslxoqkklraw.supabase.co";
  if (!offerEnabled)
    return reply("DISABLED",404);
  try {
    const {id} = await context.params;
    const body = await request.json().catch(()=>null);
    if (!/^[A-Za-z0-9_-]{1,160}$/.test(id) || body?.source !== "recruiter" ||
        !["prepare","render","apply","document"].includes(body.action)) return reply("INVALID",400);
    const db=adminClient();
    const limit=await enforceApiRateLimit(request,db,{scope:"android-offer",ipWindows:[{limit:60,windowSeconds:60}],requireIp:true});
    if(limit) return limit;
    const auth=await getAuthUser(request);
    if(!auth || auth.id!==body.owner) return reply("SESSION",401);
    const user=await db.from("User").select("id,role,cvOriginalStoragePath,cvOriginalUploadedAt,cvOriginalFileName").eq("authUserId",auth.id).single();
    const job=await db.from("RecruiterJob").select("id,updatedAt,createdAt,status,recruiterUserId,applicationReady,applicationProfile").eq("id",id).single();
    if(!user.data || !job.data) return reply("UNAVAILABLE",404);
    const actor=user.data.id, offer=job.data;
    if(body.action==="document"){
      if(user.data.role!=="RECRUITER" || actor!==offer.recruiterUserId || typeof body.reference!=="string") return reply("FORBIDDEN",403);
      const row=await db.from("Application").select("id,userId").eq("id",body.reference).eq("recruiterJobId",id).single();
      if(!row.data?.userId) return reply("NOT_FOUND",404);
      const doc=await db.from("jobly_direct_receipts").select("document").eq("application",row.data.id).eq("recruiter",actor).eq("candidate_account",row.data.userId).single();
      if(!doc.data) return reply("NOT_FOUND",404);
      const bytes=Buffer.from(String(doc.data.document).slice(2),"hex");
      if(bytes.subarray(0,5).toString()!=="%PDF-") return reply("UNAVAILABLE",503);
      return new NextResponse(new Uint8Array(bytes),{headers:{"Content-Type":"application/pdf","Content-Disposition":"attachment; filename=cv.pdf","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
    }
    if(user.data.role!=="TALENT" || actor===offer.recruiterUserId) return reply("FORBIDDEN",403);
    const revision=offer.updatedAt;
    const path=user.data.cvOriginalStoragePath;
    const version=user.data.cvOriginalUploadedAt;
    if(body.action!=="render"){
      const existing=await db.from("Application").select("id,submittedAt").eq("userId",actor).eq("recruiterJobId",id).maybeSingle();
      if(existing.error) return reply("UNAVAILABLE",503);
      if(existing.data){
        const receipt=await db.from("jobly_direct_receipts").select("sent_at").eq("application",existing.data.id).eq("recruiter",offer.recruiterUserId).eq("candidate_account",actor).maybeSingle();
        if(receipt.error) return reply("UNAVAILABLE",503);
        if(!receipt.data?.sent_at || !existing.data.submittedAt) return NextResponse.json({state:"EXISTING",revision},{status:409,headers:{"Cache-Control":"private, no-store"}});
        return NextResponse.json({state:"RECEIVED",revision,reference:existing.data.id,submittedAt:receipt.data.sent_at},{headers:{"Cache-Control":"private, no-store"}});
      }
    }
    if(offer.status!=="published" || !resolveEffectivePublicationDate({sourcePublishedAt:offer.createdAt,firstHarvestAt:null,createdAt:offer.createdAt,deadline:null}).visible) return reply("CLOSED",410);
    let pdf:string|null=null,weekly=0;
    if(body.action!=="render"){
      const profile=offer.applicationProfile;
      if(!offer.applicationReady || profile?.channel!=="JOBLY" || profile.adapterKey!=="JOBLY_ATS_CV_ONLY" || Object.keys(profile).length!==2) return NextResponse.json({state:"CLASSIC",revision},{status:422});
      if(!version || typeof path!=="string" || !path.startsWith(auth.id+"/") || !/^[a-f0-9-]{36}\.pdf$/i.test(path.slice(auth.id.length+1))) return NextResponse.json({state:"CV_REQUIRED",revision},{status:422});
      if(body.action==="prepare") return NextResponse.json({state:"READY",revision,version,file:user.data.cvOriginalFileName});
      if(body.revision!==revision || body.version!==version || body.consent!==true) return reply("STALE",409);
      const bucket=await db.storage.getBucket("talent-cvs");
      if(bucket.data?.public!==false) return reply("UNAVAILABLE",503);
      const download=await db.storage.from("talent-cvs").download(path);
      if(!download.data || download.data.size>3145728) return reply("CV_REQUIRED",422);
      const bytes=Buffer.from(await download.data.arrayBuffer());
      if(bytes.subarray(0,5).toString()!=="%PDF-") return reply("CV_REQUIRED",422);
      pdf=bytes.toString("base64");
      weekly=isTestUnlimited()?2147483647:getEntitlements(await getActivePlanCode(db,actor,"TALENT")).applicationsPerWeek;
    } else if(body.rendered!==true || body.revision!==revision) return reply("STALE",409);
    const {data,error}=await db.rpc("jobly_android_offer",{actor,offer_id:id,operation:body.action,revision,cv_path:path??null,pdf,weekly,candidate_id:newId()});
    if(error?.message.includes("QUOTA_EXCEEDED")) return reply("QUOTA",429);
    if(error || !data?.state) return reply("UNCONFIRMED",503);
    return NextResponse.json(data,{status:["RECORDED","RECEIVED"].includes(data.state)?200:409});
  }catch{return reply("UNCONFIRMED",503);}
}
