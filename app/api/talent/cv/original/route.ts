import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { adminClient, getAuthUser } from "../../../../../lib/server-auth";
import crypto from "node:crypto";

export const runtime = "nodejs";

function ownsOriginalCvPath(path: unknown, authUserId: string): path is string {
  if (typeof path !== "string" || !path.startsWith(`${authUserId}/`)) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$/i.test(path.slice(authUserId.length+1));
}

function cvChanged() {
  return NextResponse.json({ error: "CV_CHANGED", message: "Le CV a changé. Rechargez le dossier avant de continuer." }, { status: 409 });
}

async function hasPrivateCvBucket(admin: SupabaseClient) {
  const config = await admin.storage.getBucket("talent-cvs");
  return !config.error && config.data?.public === false;
}
function safeFilePart(value: unknown) {
  return String(value || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "Utilisateur";
}
async function canonicalCvFileName(admin: SupabaseClient, authUserId: string) {
  const { data } = await admin.from("User").select("username,firstName").eq("authUserId", authUserId).maybeSingle();
  const now = new Date();
  const month = new Intl.DateTimeFormat("fr-FR", { month: "long" }).format(now);
  const profile = data as { username?: unknown; firstName?: unknown } | null;
  return `CV_${safeFilePart(profile?.username)}_${safeFilePart(profile?.firstName)}_${safeFilePart(month)}_${now.getFullYear()}.pdf`;
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getAuthUser(request);
    if (!auth) return NextResponse.json({ error: "UNAUTHENTICATED", message: "Session requise." }, { status: 401 });
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File) || (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf"))) {
      return NextResponse.json({ error: "PDF_REQUIRED", message: "Le CV original doit être un PDF." }, { status: 400 });
    }
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) return NextResponse.json({ error: "STORAGE_UNAVAILABLE", message: "Stockage du CV indisponible." }, { status: 503 });
    const admin = adminClient();
    if (!await hasPrivateCvBucket(admin)) return NextResponse.json({ error: "STORAGE_UNAVAILABLE", message: "Stockage privé du CV indisponible." }, { status: 503 });
    const bytes = Buffer.from(await file.arrayBuffer());
    if (bytes.length <= 0 || bytes.length > 3 * 1024 * 1024) return NextResponse.json({ error: "PDF_TOO_LARGE", message: "Le CV original dépasse la limite de 3 Mo." }, { status: 413 });
    if (bytes.length < 5 || bytes.subarray(0, 5).toString("ascii") !== "%PDF-") {
      return NextResponse.json({ error: "PDF_INVALID", message: "Le contenu du fichier ne correspond pas à un PDF valide." }, { status: 415 });
    }
    const canonicalFileName = await canonicalCvFileName(admin, auth.id);
    const storagePath = `${auth.id}/${crypto.randomUUID()}.pdf`;
    const upload = await admin.storage.from("talent-cvs").upload(storagePath, bytes, { contentType: "application/pdf", upsert: false });
    if (upload.error) throw new Error(upload.error.message);
    const { data: user, error: userError } = await admin.from("User").select("id,cvOriginalStoragePath").eq("authUserId", auth.id).maybeSingle();
    if (userError || !user?.id) { await admin.storage.from("talent-cvs").remove([storagePath]); throw new Error(userError?.message || "Profil Jobly introuvable."); }
    const previousStoragePath = typeof user.cvOriginalStoragePath === "string" ? user.cvOriginalStoragePath : null;
    const replace = admin.from("User").update({
      cvOriginalStoragePath: storagePath,
      cvOriginalFileName: canonicalFileName,
      cvOriginalPageCount: Number(form.get("pages") || 0) || null,
      cvOriginalUploadedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }).eq("id", user.id).eq("authUserId", auth.id);
    const { data: saved, error: updateError } = await (previousStoragePath === null
      ? replace.is("cvOriginalStoragePath", null)
      : replace.eq("cvOriginalStoragePath", previousStoragePath)).select("id").maybeSingle();
    if (updateError) {
      // A lost response can hide a successful commit. Never remove a referenced file.
      const check = await admin.from("User").select("cvOriginalStoragePath").eq("id", user.id).maybeSingle();
      if (!check.error && check.data && check.data.cvOriginalStoragePath !== storagePath) {
        await admin.storage.from("talent-cvs").remove([storagePath]);
      }
      return NextResponse.json({ error: "CV_ORIGINAL_SAVE_FAILED", message: "Enregistrement non confirmé. Rechargez le dossier." }, { status: 503 });
    }
    if (!saved) {
      await admin.storage.from("talent-cvs").remove([storagePath]);
      return cvChanged();
    }
    // L'ancien fichier n'est retiré qu'après persistance du nouveau chemin.
    if (ownsOriginalCvPath(previousStoragePath, auth.id) && previousStoragePath !== storagePath) {
      await admin.storage.from("talent-cvs").remove([previousStoragePath]);
    }
    return NextResponse.json({ ok: true, stored: true, storagePath, fileName: canonicalFileName });
  } catch {
    return NextResponse.json({ error: "CV_ORIGINAL_SAVE_FAILED", message: "Impossible d’enregistrer le CV original." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await getAuthUser(request);
    if (!auth) return NextResponse.json({ error: "UNAUTHENTICATED", message: "Session requise." }, { status: 401 });
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) return NextResponse.json({ error: "STORAGE_UNAVAILABLE", message: "Stockage du CV indisponible." }, { status: 503 });
    const admin = adminClient();
    const { data: user, error } = await admin.from("User").select("id,cvOriginalStoragePath").eq("authUserId", auth.id).maybeSingle();
    if (error) throw new Error(error.message);
    if (!user?.id) return NextResponse.json({ error: "USER_NOT_FOUND", message: "Profil Jobly introuvable." }, { status: 404 });
    if (user.cvOriginalStoragePath && !ownsOriginalCvPath(user.cvOriginalStoragePath, auth.id)) return NextResponse.json({ error: "CV_PATH_INVALID", message: "Référence du CV à vérifier." }, { status: 409 });
    if (!user.cvOriginalStoragePath) return NextResponse.json({ ok: true });
    const removed = await admin.storage.from("talent-cvs").remove([user.cvOriginalStoragePath]);
    if (removed.error) return NextResponse.json({ error: "CV_ORIGINAL_DELETE_FAILED", message: "Suppression du fichier non confirmée." }, { status: 503 });
    const { data: cleared, error: updateError } = await admin.from("User").update({ cvOriginalStoragePath: null, cvOriginalFileName: null, cvOriginalPageCount: null, cvOriginalUploadedAt: null, updatedAt: new Date().toISOString() })
      .eq("id", user.id).eq("authUserId", auth.id).eq("cvOriginalStoragePath", user.cvOriginalStoragePath)
      .select("id").maybeSingle();
    if (updateError) throw new Error(updateError.message);
    if (!cleared) return cvChanged();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "CV_ORIGINAL_DELETE_FAILED", message: "Impossible de supprimer le CV original." }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const auth = await getAuthUser(request);
    if (!auth) {
      return NextResponse.json({ error: "UNAUTHENTICATED", message: "Session requise." }, { status: 401 });
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) {
      return NextResponse.json({ error: "STORAGE_UNAVAILABLE", message: "Stockage du CV indisponible." }, { status: 503 });
    }

    const admin = adminClient();

    const { data: user, error: userError } = await admin
      .from("User")
      .select("cvOriginalStoragePath,cvOriginalFileName")
      .eq("authUserId", auth.id)
      .maybeSingle();

    if (userError) throw new Error(userError.message);
    if (!user?.cvOriginalStoragePath) {
      return NextResponse.json({ error: "CV_NOT_FOUND", message: "Aucun CV original enregistré." }, { status: 404 });
    }

    if (!ownsOriginalCvPath(user.cvOriginalStoragePath, auth.id)) return NextResponse.json({ error: "CV_PATH_INVALID", message: "Référence du CV à vérifier." }, { status: 409 });
    if (!await hasPrivateCvBucket(admin)) return NextResponse.json({ error: "STORAGE_UNAVAILABLE", message: "Stockage privé du CV indisponible." }, { status: 503 });
    const { data, error } = await admin.storage
      .from("talent-cvs")
      .createSignedUrl(user.cvOriginalStoragePath, 60);

    if (error || !data?.signedUrl) {
      throw new Error(error?.message || "Impossible de générer le lien sécurisé du CV.");
    }

    return NextResponse.json({
      ok: true,
      fileName: user.cvOriginalFileName || "CV-Jobly.pdf",
      url: data.signedUrl,
      expiresIn: 60,
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({
      error: "CV_ORIGINAL_FAILED",
      message: "Impossible de récupérer le CV original.",
    }, { status: 500 });
  }
}
