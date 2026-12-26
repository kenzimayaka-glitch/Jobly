import { NextRequest, NextResponse } from "next/server";
import { adminClient } from "@/lib/server-auth";

import { publicationHeaders, shareAvailable } from "@/lib/talentPublication";

export const dynamic = "force-dynamic";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const hidden = () => NextResponse.json({ message: "Ce partage CV n'est plus disponible." }, { status: 404, headers: publicationHeaders });
  try {
    const { token } = await params;
    const supabase = adminClient();
    const { data: share, error } = await supabase.from("CVShare").select("*").eq("token", token).maybeSingle();
    if (error) throw error;
    if (!share || !shareAvailable(share)) return hidden();

    const [userRes, profileRes, expRes, skillRes, eduRes] = await Promise.all([
      supabase.from("User").select("id,displayName,firstName,lastName,profilePhotoUrl,englishLevel,licences").eq("id", share.userId).single(),
      supabase.from("Profile").select("*").eq("userId", share.userId).maybeSingle(),
      supabase.from("Experience").select("*").eq("userId", share.userId).order("startDate", { ascending: false }),
      supabase.from("Skill").select("*").eq("userId", share.userId).order("name"),
      supabase.from("Education").select("*").eq("userId", share.userId).order("startDate", { ascending: false }),
    ]);
    for (const r of [userRes, profileRes, expRes, skillRes, eduRes]) if (r.error) throw new Error(r.error.message);
    // A concurrent withdrawal must also prevent counting a view. Bind the
    // write to the same link, owner and validity window as the initial read.
    let view = supabase.from("CVShare").update({ viewCount: (share.viewCount || 0) + 1 })
      .eq("id", share.id).eq("userId", share.userId).eq("token", token).is("revokedAt", null);
    view = share.expiresAt === null
      ? view.is("expiresAt", null)
      : view.gt("expiresAt", new Date().toISOString());
    const latest = await view.select("revokedAt,expiresAt").maybeSingle();
    if (latest.error) throw latest.error;
    if (!shareAvailable(latest.data)) return hidden();

    return NextResponse.json({
      share: { token, jobTitle: share.jobTitleSnapshot, companyName: share.companyNameSnapshot },
      user: userRes.data, profile: profileRes.data ? { firstName: profileRes.data.firstName, lastName: profileRes.data.lastName, headline: profileRes.data.headline, summary: profileRes.data.summary, location: profileRes.data.location, targetRoles: profileRes.data.targetRoles, preferredSectors: profileRes.data.preferredSectors, targetCities: profileRes.data.targetCities, contractPreferences: profileRes.data.contractPreferences, remotePreference: profileRes.data.remotePreference } : null,
      experiences: expRes.data || [], skills: skillRes.data || [], education: eduRes.data || [],
    }, { headers: publicationHeaders });
  } catch {
    return NextResponse.json({ message: "Impossible de charger le CV." }, { status: 500, headers: publicationHeaders });
  }
}
