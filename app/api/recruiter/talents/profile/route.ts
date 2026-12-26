import { NextRequest, NextResponse } from "next/server";
import { adminClient, ensureUser, getAuthUser } from "../../../../../lib/server-auth";
import { publicationHeaders } from "@/lib/talentPublication";

export async function GET(request: NextRequest) {
  const json = (body: unknown, status = 200) =>
    NextResponse.json(body, { status, headers: publicationHeaders });
  const hidden = () => json({ message: "Profil public introuvable." }, 404);
  try {
    const auth = await getAuthUser(request);
    if (!auth) return json({ message: "Session requise." }, 401);
    const db = adminClient();
    const me = await ensureUser(db, auth);
    if (me.role !== "RECRUITER" && me.role !== "ADMIN") {
      return json({ message: "Espace recruteur requis." }, 403);
    }
    const id = new URL(request.url).searchParams.get("userId");
    if (!id) return json({ message: "Talent manquant." }, 400);
    const visible = await db.from("Profile").select("userId").eq("userId", id)
      .eq("publicDiscoverable", true).maybeSingle();
    if (visible.error) throw visible.error;
    if (!visible.data) return hidden();
    const [user, experiences, skills] = await Promise.all([
      db.from("User")
        .select("displayName,profilePhotoUrl,executiveSummary,portfolioBusiness,advertisingVideoUrl,pitchVideoUrl,pitchVideoDurationMs")
        .eq("id", id).single(),
      db.from("Experience").select("title,company,startDate,endDate,description")
        .eq("userId", id).order("startDate", { ascending: false }),
      db.from("Skill").select("name,level").eq("userId", id).order("name"),
    ]);
    if (user.error || experiences.error || skills.error) throw new Error("Données indisponibles");
    const profile = await db.from("Profile")
      .select("userId,firstName,lastName,headline,summary,location,targetRoles,publicDiscoverable")
      .eq("userId", id).eq("publicDiscoverable", true).maybeSingle();
    if (profile.error) throw profile.error;
    if (!profile.data) return hidden();
    return json({ profile: profile.data, user: user.data, experiences: experiences.data, skills: skills.data });
  } catch {
    return json({ message: "Impossible de charger le profil." }, 500);
  }
}
