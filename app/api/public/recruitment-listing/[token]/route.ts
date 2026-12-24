import {NextRequest,NextResponse} from "next/server";
import {loadPublicOfficialListing} from "@/lib/recruitment360/publicListing";
import {safeName} from "@/lib/recruitment360/officialListing";

export const runtime="nodejs";
export const dynamic="force-dynamic";

export async function GET(_request:NextRequest,context:{params:Promise<{token:string}>}){
  const headers={"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex, nofollow"};
  try {
    const {token}=await context.params;
    if(!/^[A-Za-z0-9_-]{20,100}$/.test(token))throw new Error("INVALID");
    const data=await loadPublicOfficialListing(token);
    // Never serialize the underlying applicant records, IDs or consent fields.
    const posts=data.posts.map(post=>({title:post.title,entries:post.candidates.map(safeName)}));
    const errata=(data.errata||[]).map(({number,summary,details})=>({number,summary,details}));
    return NextResponse.json({companyName:data.companyName,city:data.city,stage:data.stage,
      version:data.versionNumber,posts,errata,signerTitle:data.signerTitle},{headers});
  } catch {
    return NextResponse.json({message:"Publication indisponible."},{status:404,headers});
  }
}
