import { NextRequest, NextResponse } from "next/server";
import { adminClient, getAuthUser } from "../../../../lib/server-auth";
import crypto from "node:crypto";
import { normalizeProfileImage, ProfileImageError } from "@/lib/b5-profile-image";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);
    if (!authUser) return NextResponse.json({ message: "Session requise." }, { status: 401 });
    const form = await request.formData().catch(() => null);
    if (!form) return NextResponse.json({ message: "Formulaire invalide." }, { status: 400 });
    const kind = form.get("kind") === "hero" ? "hero" : "profile";
    const file = form.get("photo");
    if (!(file instanceof File)) return NextResponse.json({ message: "Photo manquante." }, { status: 400 });
    if (file.size > (kind === "hero" ? 10 : 5) * 1024 * 1024) return NextResponse.json({ message: "Image trop volumineuse." }, { status: 413 });
    const image = await normalizeProfileImage(new Uint8Array(await file.arrayBuffer()), file.type, kind);

    const supabase = adminClient();
    const bucket = "profile-photos";
    const { data: buckets } = await supabase.storage.listBuckets();
    if (!buckets?.some((b) => b.name === bucket)) {
      const { error } = await supabase.storage.createBucket(bucket, { public: true, fileSizeLimit: "5MB", allowedMimeTypes: ["image/*"] });
      if (error && !error.message.toLowerCase().includes("already exists")) throw new Error(error.message);
    }

    const { data: user, error: userError } = await supabase.from("User").select("id,profilePhotoUrl").eq("authUserId", authUser.id).maybeSingle();
    if (userError) throw new Error("Profile lookup failed");
    if (!user) return NextResponse.json({ message: "Profil JOBLY introuvable." }, { status: 404 });

    let path: string;
    if (kind === "hero") {
      const sourceUrl = user.profilePhotoUrl;
      const publicMarker = "/storage/v1/object/public/profile-photos/";
      const sourceIndex = typeof sourceUrl === "string" ? sourceUrl.indexOf(publicMarker) : -1;
      if (sourceIndex < 0) return NextResponse.json({ message: "Photo source introuvable." }, { status: 409 });
      const sourcePath = sourceUrl.slice(sourceIndex + publicMarker.length);
      const sourceName = sourcePath.slice(authUser.id.length + 1);
      if (!sourcePath.startsWith(`${authUser.id}/`) || !/^[0-9a-f-]{36}\.(?:jpg|jpeg|png|webp)$/i.test(sourceName) || supabase.storage.from(bucket).getPublicUrl(sourcePath).data.publicUrl !== sourceUrl) {
        return NextResponse.json({ message: "Photo source invalide." }, { status: 403 });
      }
      path = `${sourcePath}.hero.png`;
    } else {
      path = `${authUser.id}/${crypto.randomUUID()}.${image.extension}`;
    }
    const { error: uploadError } = await supabase.storage.from(bucket).upload(path, image.bytes, { contentType: image.mime, upsert: false, cacheControl: "60" });
    if (uploadError && !(kind === "hero" && /already exists|duplicate/i.test(uploadError.message))) throw new Error(uploadError.message);
    const { data: publicData } = supabase.storage.from(bucket).getPublicUrl(path);

    if (kind === "profile") {
      // Reuse the CV upload/compensation pattern, but require an acknowledged row
      // and compare the previous value so concurrent uploads cannot silently win.
      const update = supabase.from("User").update({ profilePhotoUrl: publicData.publicUrl, updatedAt: new Date().toISOString() }).eq("id", user.id).eq("authUserId", authUser.id);
      const previous = user.profilePhotoUrl ?? null;
      const { data: saved, error: updateError } = await (previous === null ? update.is("profilePhotoUrl", null) : update.eq("profilePhotoUrl", previous)).select("profilePhotoUrl").maybeSingle();
      if (updateError || saved?.profilePhotoUrl !== publicData.publicUrl) {
        // If the DB response was ambiguous, read back before compensating.
        // Never delete a possibly committed image when the read itself fails.
        const { data: current, error: readError } = await supabase.from("User").select("profilePhotoUrl").eq("id", user.id).eq("authUserId", authUser.id).maybeSingle();
        if (readError) return NextResponse.json({ message: "Enregistrement non confirmé. Rechargez le profil avant de réessayer." }, { status: 503 });
        if (current?.profilePhotoUrl !== publicData.publicUrl) {
          const { error: cleanupError } = await supabase.storage.from(bucket).remove([path]);
          if (cleanupError) return NextResponse.json({ message: "Enregistrement non confirmé ; nettoyage à vérifier." }, { status: 503 });
          return NextResponse.json({ message: "La photo n'a pas été enregistrée. Rechargez le profil." }, { status: updateError ? 500 : 409 });
        }
      }
      const heroUrl = supabase.storage.from(bucket).getPublicUrl(`${path}.hero.png`).data.publicUrl;
      return NextResponse.json({ ok: true, url: publicData.publicUrl, heroUrl });
    }

    // A Hero generated for a source replaced during processing must not be
    // reported as current. Only remove a new object from this request.
    const { data: current, error: readError } = await supabase.from("User").select("profilePhotoUrl").eq("id", user.id).eq("authUserId", authUser.id).maybeSingle();
    if (readError) return NextResponse.json({ message: "Visuel non confirmé. Rechargez le profil." }, { status: 503 });
    if (current?.profilePhotoUrl !== user.profilePhotoUrl) {
      if (!uploadError) {
        const { error: cleanupError } = await supabase.storage.from(bucket).remove([path]);
        if (cleanupError) return NextResponse.json({ message: "Visuel non confirmé ; nettoyage à vérifier." }, { status: 503 });
      }
      return NextResponse.json({ message: "La photo source a changé. Rechargez le profil." }, { status: 409 });
    }
    return NextResponse.json({ ok: true, url: publicData.publicUrl });
  } catch (error) {
    if (error instanceof ProfileImageError) return NextResponse.json({ message: error.message }, { status: error.status });
    return NextResponse.json({ message: "Impossible d'enregistrer la photo." }, { status: 500 });
  }
}
