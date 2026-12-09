import { NextRequest, NextResponse } from "next/server";
import { ensureUser, getAuthUser, adminClient } from "@/lib/server-auth";
import { getJiaAvailableEcosystems, isJiaEcosystem } from "@/lib/jia/access";
import { runJiaBrain } from "@/lib/jia/brain";
import { runUnifiedCognitiveCycle } from "@/lib/jia/runtime";
import {isAfricanLanguage} from "@/lib/i18n/africaLanguages";
import {runMultilingualText,useMultilingualReadOnly} from "@/lib/jia/multilingual";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthUser(req);
    if (!auth) return NextResponse.json({ message: "Session requise." }, { status: 401 });
    const sb = adminClient();
    const user = await ensureUser(sb, auth);
    if (!user.privacyAcceptedAt) {
      return NextResponse.json({ message: "Le consentement de confidentialité est requis pour J’IA." }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const action = typeof body?.action === "string" ? body.action : "";
    const message = typeof body?.message === "string" ? body.message : "";
    const requestedEcosystem = String(body?.ecosystem || "TALENT").toUpperCase();
    if (!isJiaEcosystem(requestedEcosystem)) {
      return NextResponse.json({ message: "Écosystème J’IA invalide." }, { status: 400 });
    }

    const availableEcosystems = await getJiaAvailableEcosystems(sb, user, auth.id);
    if (!availableEcosystems.includes(requestedEcosystem)) {
      return NextResponse.json({ message: "Cet espace J’IA n'est pas autorisé pour ce compte." }, { status: 403 });
    }

    const ecosystem = requestedEcosystem;
    // Expanded languages and explicit translation cannot enter the action/cognitive path.
    if(body?.lang!==undefined&&!isAfricanLanguage(body.lang))return NextResponse.json({message:"Langue non prise en charge."},{status:400});
    if(isAfricanLanguage(body?.lang)&&useMultilingualReadOnly(body.lang,body?.languageMode)){
      try{return NextResponse.json({ok:true,...await runMultilingualText(message,body.lang,body.languageMode==="translation"?"translation":"conversation")},{headers:{"Cache-Control":"private, no-store"}});}
      catch{return NextResponse.json({ok:false,message:"Traduction ou réponse multilingue indisponible. / Multilingual response unavailable."},{status:503});}
    }
    const recentDialogue = Array.isArray(body?.recentDialogue)
      ? body.recentDialogue.filter((value: unknown): value is string => typeof value === "string").slice(-6)
      : [];

    const cognitive = await runUnifiedCognitiveCycle(sb, {
      userId: String(user.id),
      ecosystem,
      path: typeof body?.path === "string" ? body.path : "",
      action,
      message,
      includeInternet: false,
    });

    // The legacy conversational Brain is scoped to Talent, Recruiter and Partner.
    // ADMIN stays on the dedicated CEO/cognitive path and is never downgraded to a
    // personal Talent context.
    const result = ecosystem === "ADMIN"
      ? {
          message: cognitive.recommendations[0]
            ? `Synthèse administrateur prête. Première priorité identifiée : ${cognitive.recommendations[0].title}.`
            : "Espace administrateur connecté. Aucun point prioritaire n’a été identifié dans ce cycle.",
          intent: "ADMIN_OVERVIEW",
          confidence: cognitive.recommendations[0]?.confidence ?? "MEDIUM",
          provider: "JIA_RUNTIME",
        }
      : await runJiaBrain({
          userId: String(user.id),
          ecosystem,
          message,
          path: typeof body?.path === "string" ? body.path : "",
          action: typeof body?.action === "string" ? body.action : "",
          proactive: Boolean(body?.proactive),
          lang: body?.lang === "en" ? "en" : "fr",
          recentDialogue,
        });

    return NextResponse.json({ ok: true, cognitive, ...result });
  } catch (error) {
    return NextResponse.json({
      message: error instanceof Error ? error.message : "J’IA est temporairement indisponible.",
    }, { status: 500 });
  }
}
