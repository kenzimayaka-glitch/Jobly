"use client";

import {useI18n} from "@/lib/i18n";
import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  GraduationCap,
  MapPin,
  RefreshCw,
  UserRound,
} from "lucide-react";
import type { JiaWorkspaceBlock, JiaWorkspaceOffer } from "@/lib/jia/workspace";
import {
  JIA_DOCUMENT_PRESENTATIONS,
  JIA_OFFER_PRESENTATIONS,
  JIA_QUESTION_PRESENTATIONS,
} from "@/lib/jia/visual-variations";

type ProfileSavePayload = {
  messageId: string;
  displayName: string;
  phone: string;
  headline: string;
  summary: string;
  location: string;
  skills: string[];
};

type Props = {
  block: JiaWorkspaceBlock;
  messageId: string;
  variationIndex: number;
  onPrepareApplication: (offer: JiaWorkspaceOffer) => Promise<void>;
  onNavigate: (href: string) => void;
  onSaveProfile: (args: ProfileSavePayload) => Promise<void>;
  onUploadCv: (args: { messageId: string; file: File }) => Promise<boolean>;
  onUpdateWorkspace: (messageId: string, workspace: JiaWorkspaceBlock) => void;
  onSubmitAssessment: (args: {
    messageId: string;
    assessmentId: string;
    answers: Record<string, unknown>;
    score: number;
    resultSummary: string;
  }) => Promise<void>;
  onSubmitApplication: (args: { messageId: string; applicationId: string; letter: string }) => Promise<void>;
};

const surface = "rounded-2xl border border-[#DCE6F2] bg-white p-3.5 shadow-[0_8px_22px_rgba(16,43,85,.045)]";
const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#1264EB] px-3.5 py-2 text-[11px] font-extrabold text-white transition hover:bg-[#0D52C5] disabled:cursor-not-allowed disabled:opacity-50";
const secondary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#DCE6F2] bg-white px-3.5 py-2 text-[11px] font-extrabold text-[#31547F] transition hover:border-[#1264EB]/50";

// Localized static list labels; server-provided data and permissions remain unchanged.
const WORKSPACE_LIST_COPY={
  "fr": {
    "offers": "Offres Jobly",
    "live": "Offres Jobly en direct",
    "available": "disponibles",
    "deadline": "Limite",
    "remote": "Télétravail",
    "hybrid": "Hybride",
    "onsite": "Sur site",
    "emptyOffers": "Aucune offre ne correspond à cette recherche pour le moment.",
    "expandSearch": "La recherche a été faite dans le flux Jobly authentifié. Tu peux élargir les critères depuis la page Offres.",
    "allOffers": "Ouvrir toutes les offres",
    "unknownCompany": "Entreprise non précisée",
    "match": "match",
    "prepare": "Préparer ma candidature",
    "unverified": "Candidature directe non vérifiée",
    "source": "Voir la source",
    "applications": "Mes candidatures",
    "preparedSent": "Préparées / envoyées",
    "views": "Vues",
    "interviews": "Entretiens",
    "emptyApplications": "Aucune candidature enregistrée pour le moment.",
    "unavailable": "Offre non disponible",
    "details": "Détails à confirmer"
  },
  "en": {
    "offers": "Jobly jobs",
    "live": "Live Jobly jobs",
    "available": "available",
    "deadline": "Deadline",
    "remote": "Remote",
    "hybrid": "Hybrid",
    "onsite": "On-site",
    "emptyOffers": "No jobs match this search right now.",
    "expandSearch": "The search used the authenticated Jobly feed. You can broaden your criteria on the Jobs page.",
    "allOffers": "Open all jobs",
    "unknownCompany": "Company unspecified",
    "match": "match",
    "prepare": "Prepare my application",
    "unverified": "Direct application not verified",
    "source": "View source",
    "applications": "My applications",
    "preparedSent": "Prepared / sent",
    "views": "Viewed",
    "interviews": "Interviews",
    "emptyApplications": "No applications recorded yet.",
    "unavailable": "Job unavailable",
    "details": "Details to confirm"
  },
  "ar": {
    "offers": "وظائف Jobly",
    "live": "وظائف Jobly المباشرة",
    "available": "متاحة",
    "deadline": "الموعد النهائي",
    "remote": "عن بُعد",
    "hybrid": "هجين",
    "onsite": "حضوري",
    "emptyOffers": "لا توجد وظائف تطابق هذا البحث حاليًا.",
    "expandSearch": "تم البحث في خدمة Jobly الموثّقة. يمكنك توسيع معايير البحث من صفحة الوظائف.",
    "allOffers": "عرض كل الوظائف",
    "unknownCompany": "الشركة غير محددة",
    "match": "تطابق",
    "prepare": "إعداد طلبي",
    "unverified": "التقديم المباشر غير موثّق",
    "source": "عرض المصدر",
    "applications": "طلباتي",
    "preparedSent": "مُعدّة / مُرسلة",
    "views": "تمت مشاهدتها",
    "interviews": "المقابلات",
    "emptyApplications": "لا توجد طلبات مسجلة حتى الآن.",
    "unavailable": "الوظيفة غير متاحة",
    "details": "تفاصيل تحتاج إلى تأكيد"
  },
  "pt": {
    "offers": "Ofertas Jobly",
    "live": "Ofertas Jobly em direto",
    "available": "disponíveis",
    "deadline": "Prazo",
    "remote": "Remoto",
    "hybrid": "Híbrido",
    "onsite": "Presencial",
    "emptyOffers": "Nenhuma oferta corresponde a esta pesquisa de momento.",
    "expandSearch": "A pesquisa foi efetuada no feed autenticado da Jobly. Podes alargar os critérios na página Ofertas.",
    "allOffers": "Abrir todas as ofertas",
    "unknownCompany": "Empresa não indicada",
    "match": "correspondência",
    "prepare": "Preparar a minha candidatura",
    "unverified": "Candidatura direta não verificada",
    "source": "Ver fonte",
    "applications": "As minhas candidaturas",
    "preparedSent": "Preparadas / enviadas",
    "views": "Vistas",
    "interviews": "Entrevistas",
    "emptyApplications": "Ainda não há candidaturas registadas.",
    "unavailable": "Oferta indisponível",
    "details": "Detalhes a confirmar"
  },
  "es": {
    "offers": "Ofertas de Jobly",
    "live": "Ofertas de Jobly en directo",
    "available": "disponibles",
    "deadline": "Fecha límite",
    "remote": "Remoto",
    "hybrid": "Híbrido",
    "onsite": "Presencial",
    "emptyOffers": "Por ahora, ninguna oferta coincide con esta búsqueda.",
    "expandSearch": "La búsqueda se realizó en el feed autenticado de Jobly. Puedes ampliar los criterios en la página Ofertas.",
    "allOffers": "Abrir todas las ofertas",
    "unknownCompany": "Empresa sin especificar",
    "match": "coincidencia",
    "prepare": "Preparar mi candidatura",
    "unverified": "Candidatura directa no verificada",
    "source": "Ver fuente",
    "applications": "Mis candidaturas",
    "preparedSent": "Preparadas / enviadas",
    "views": "Vistas",
    "interviews": "Entrevistas",
    "emptyApplications": "Todavía no hay candidaturas registradas.",
    "unavailable": "Oferta no disponible",
    "details": "Detalles por confirmar"
  },
  "sw": {
    "offers": "Nafasi za Jobly",
    "live": "Nafasi za Jobly za sasa",
    "available": "zinapatikana",
    "deadline": "Tarehe ya mwisho",
    "remote": "Kazi ya mbali",
    "hybrid": "Mseto",
    "onsite": "Ofisini",
    "emptyOffers": "Hakuna nafasi zinazolingana na utafutaji huu kwa sasa.",
    "expandSearch": "Utafutaji ulifanywa kwenye huduma ya Jobly iliyothibitishwa. Unaweza kupanua vigezo kwenye ukurasa wa Nafasi.",
    "allOffers": "Fungua nafasi zote",
    "unknownCompany": "Kampuni haijatajwa",
    "match": "ulinganifu",
    "prepare": "Andaa ombi langu",
    "unverified": "Ombi la moja kwa moja halijathibitishwa",
    "source": "Tazama chanzo",
    "applications": "Maombi yangu",
    "preparedSent": "Yaliyoandaliwa / yaliyotumwa",
    "views": "Yaliyotazamwa",
    "interviews": "Mahojiano",
    "emptyApplications": "Hakuna maombi yaliyorekodiwa bado.",
    "unavailable": "Nafasi haipatikani",
    "details": "Maelezo ya kuthibitisha"
  }
} as const;

function OffersBlock({ block, onPrepareApplication, onNavigate, variationIndex }: {
  block: Extract<JiaWorkspaceBlock, { kind: "offers" }>;
  onPrepareApplication: Props["onPrepareApplication"];
  onNavigate: Props["onNavigate"];
  variationIndex: number;
}) {
  const {displayLanguage,locale}=useI18n();
  const copy=WORKSPACE_LIST_COPY[displayLanguage];
  const [busyOffer, setBusyOffer] = useState<string | null>(null);
  const presentation = JIA_OFFER_PRESENTATIONS[variationIndex % JIA_OFFER_PRESENTATIONS.length];
  const metadata = (offer: JiaWorkspaceOffer) => ({
    location: offer.location ? <span className="inline-flex items-center gap-1"><MapPin size={11}/>{offer.location}</span> : null,
    contract: offer.contractType ? <span className="inline-flex items-center gap-1"><BriefcaseBusiness size={11}/>{offer.contractType}</span> : null,
    deadline: offer.deadline ? <span className="inline-flex items-center gap-1"><CalendarClock size={11}/>{copy.deadline} {new Date(offer.deadline).toLocaleDateString(locale)}</span> : null,
    remote: offer.remoteMode ? <span>{offer.remoteMode === "YES" ? copy.remote : offer.remoteMode === "PARTIAL" ? copy.hybrid : copy.onsite}</span> : null,
  });
  const metaClass = presentation.density === "airy" ? "gap-x-4 gap-y-2" : presentation.density === "compact" ? "gap-x-2 gap-y-0.5" : "gap-x-3 gap-y-1";
  return (
    <section className="mt-3 space-y-2.5" aria-label={copy.offers} data-jia-offer-presentation={presentation.id}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[9px] font-black uppercase tracking-[.14em] text-[#6B7C92]">{copy.live}</span>
        <span className="rounded-full bg-[#FFF4BE] px-2.5 py-1 text-[10px] font-black text-[#775900]">
          {block.totalAvailable.toLocaleString(locale)} {copy.available}
        </span>
      </div>
      {block.error && <p role="status" className="rounded-xl bg-[#FFF4E8] p-3 text-[11px] leading-5 text-[#92520C]">{block.error}</p>}
      {block.offers.length === 0 && (
        <div className={surface}>
          <p className="text-[12px] font-bold text-[#173A6B]">{copy.emptyOffers}</p>
          <p className="mt-1 text-[11px] leading-5 text-[#6B7C92]">{copy.expandSearch}</p>
          <button type="button" onClick={() => onNavigate("/jobs")} className={secondary + " mt-3"}>{copy.allOffers} <ArrowUpRight size={13}/></button>
        </div>
      )}
      <div className={block.offers.length > 1 && presentation.columns === 2 ? "grid grid-cols-1 gap-2.5 sm:grid-cols-2" : "grid grid-cols-1 gap-2.5"}>
      {block.offers.map((offer) => (
        <article key={offer.source + ":" + offer.id}
          data-jia-offer-structure={presentation.structure}
          className={surface + " " + (presentation.density === "airy" ? "p-4" : presentation.density === "compact" ? "p-2.5" : "p-3.5") + " " + (presentation.structure === "editorial" ? "rounded-[28px] border-t-4 border-t-[#FFD21A]" : presentation.structure === "timeline" ? "rounded-r-2xl rounded-l-sm border-l-4 border-l-[#1264EB]" : presentation.structure === "spotlight" ? "shadow-[0_16px_42px_rgba(18,100,235,.12)]" : presentation.structure === "list" ? "rounded-lg shadow-none" : presentation.structure === "dossier" ? "border-2 border-[#DCE6F2]" : presentation.structure === "mosaic" ? "rounded-[26px] bg-gradient-to-br from-white to-[#F2F7FF]" : "")}>
          <div className={presentation.structure === "split" || presentation.structure === "comparison" ? "grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto]" : "flex items-start justify-between gap-3"}>
            <div className="min-w-0">
              <h3 className="text-[13px] font-extrabold leading-5 text-[#10233F]">{offer.title}</h3>
              <p className="mt-0.5 text-[11px] font-semibold text-[#526A87]">{offer.companyName || copy.unknownCompany}</p>
            </div>
            {offer.matchPercent !== null && (
              <span
                data-jia-match-placement={presentation.matchPlacement}
                className={`max-w-[42%] shrink-0 whitespace-normal break-words rounded-full bg-[#EAF4EE] px-2.5 py-1 text-center text-[10px] font-black text-[#187443] ${presentation.matchPlacement === "ribbon" ? "rounded-r-none border-l-4 border-[#187443]" : presentation.matchPlacement === "footer" ? "self-end" : presentation.matchPlacement === "inline" ? "text-[9px]" : presentation.matchPlacement === "aside" ? "mt-1" : ""}`}>
                {Math.round(offer.matchPercent).toLocaleString(locale)} % {copy.match}
              </span>
            )}
          </div>
          <div className={`mt-2 flex flex-wrap text-[10px] font-medium text-[#6B7C92] ${metaClass}`}>
            {presentation.metadataOrder.map((key) => {
              const item = metadata(offer)[key];
              return item ? <span key={key}>{item}</span> : null;
            })}
            {!presentation.metadataOrder.includes("remote") && metadata(offer).remote}
          </div>
          <div className={`mt-3 flex flex-wrap gap-2 ${presentation.actionPlacement === "stacked" ? "flex-col items-stretch" : presentation.actionPlacement === "rail" ? "sm:flex-col" : presentation.actionPlacement === "split" ? "justify-between" : ""}`}>
            {offer.applicationReady ? (
              <button type="button" disabled={busyOffer !== null} className={primary}
                onClick={async () => { setBusyOffer(offer.id); try { await onPrepareApplication(offer); } finally { setBusyOffer(null); } }}>
                {busyOffer === offer.id ? <RefreshCw size={13} className="animate-spin"/> : <FileText size={13}/>}
                {copy.prepare}
              </button>
            ) : (
              <span className="inline-flex min-h-9 items-center rounded-xl bg-[#F2F5F9] px-3 text-[10px] font-bold text-[#68798F]">{copy.unverified}</span>
            )}
            {offer.sourceUrl && /^https?:\/\//i.test(offer.sourceUrl) && (
              <a className={secondary} href={offer.sourceUrl} target="_blank" rel="noopener noreferrer">{copy.source} <ArrowUpRight size={13}/></a>
            )}
          </div>
        </article>
      ))}
      </div>
    </section>
  );
}

function ApplicationsBlock({ block }: { block: Extract<JiaWorkspaceBlock, { kind: "applications" }> }) {
  const {displayLanguage,locale}=useI18n();
  const copy=WORKSPACE_LIST_COPY[displayLanguage];
  return (
    <section className="mt-3 space-y-2.5" aria-label={copy.applications}>
      <div className="grid grid-cols-3 gap-2">
        {[
          [copy.preparedSent, block.counters.envoyees],
          [copy.views, block.counters.vues],
          [copy.interviews, block.counters.entretien],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-xl bg-[#F3F7FC] px-2 py-2.5 text-center">
            <p className="text-[18px] font-black tabular-nums text-[#1264EB]">{Number(value).toLocaleString(locale)}</p>
            <p className="mt-0.5 text-[9px] font-bold text-[#64758B]">{label}</p>
          </div>
        ))}
      </div>
      {block.error && <p role="status" className="rounded-xl bg-[#FFF4E8] p-3 text-[11px] text-[#92520C]">{block.error}</p>}
      {block.applications.length === 0 && <p className={surface + " text-[11px] text-[#6B7C92]"}>{copy.emptyApplications}</p>}
      {block.applications.slice(0, 6).map((item) => (
        <article key={item.id} className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-[#E5EBF3] bg-white p-3">
          <div className="min-w-0">
            <p className="text-[12px] font-extrabold text-[#173A6B]">{item.job?.title || copy.unavailable}</p>
            <p className="mt-0.5 text-[10px] text-[#718198]">{[item.job?.companyName, item.job?.location].filter(Boolean).join(" · ") || copy.details}</p>
          </div>
          <span className="max-w-full shrink-0 whitespace-normal break-words rounded-full bg-[#F1F5FA] px-2 py-1 text-[9px] font-extrabold text-[#52637A] sm:max-w-[42%] sm:text-right">{item.statusLabel || item.status}</span>
        </article>
      ))}
    </section>
  );
}

// Static workspace labels; never translate or mutate canonical server payloads here.
const WORKSPACE_DETAIL_COPY={
  "fr": {
    "today": "Aujourd'hui",
    "profile": "Mon profil et mon CV",
    "talent": "Mon profil Talent",
    "headline": "Titre professionnel à renseigner",
    "skills": "Compétences",
    "experience": "Expériences",
    "educationCount": "Formations",
    "work": "Expérience professionnelle",
    "education": "Formation",
    "closeEdit": "Fermer l'édition",
    "edit": "Modifier ici",
    "full": "Profil complet",
    "cvs": "Mes CV",
    "imported": "CV importé",
    "uploading": "Enregistrement du CV…",
    "replace": "Remplacer le CV PDF",
    "name": "Nom affiché",
    "jobTitle": "Intitulé professionnel",
    "location": "Localisation",
    "phone": "Téléphone",
    "summary": "Résumé professionnel",
    "skillsInput": "Compétences (séparées par des virgules)",
    "cancel": "Annuler",
    "saving": "Enregistrement…",
    "save": "Enregistrer le profil",
    "saved": "Profil enregistré dans Jobly.",
    "saveError": "Impossible d'enregistrer le profil.",
    "cvSaved": "CV original mis à jour dans Jobly.",
    "cvError": "Impossible de remplacer le CV.",
    "quiz": "Questionnaire J’IA",
    "adaptive": "questions adaptatives",
    "questions": "questions",
    "question": "Question",
    "of": "sur",
    "continue": "Continuer selon ma réponse",
    "validate": "Valider mes réponses",
    "quizError": "Impossible d'enregistrer les réponses.",
    "disclaimer": "Exercice facultatif. Le score est indicatif et ne constitue ni une certification ni une décision de recrutement. Le mode adaptatif ajuste la difficulté dans une banque de questions préparée.",
    "sent": "Candidature envoyée",
    "prepared": "Candidature préparée — pas encore envoyée",
    "channel": "Canal",
    "confirm": "à confirmer",
    "recipient": "E-mail destinataire",
    "subject": "Objet",
    "review": "Relis et ajuste ta lettre avant l’envoi",
    "sendError": "L’envoi n’a pas été confirmé.",
    "sending": "Envoi en cours…",
    "send": "Relire, confirmer et envoyer",
    "sentStatus": "Le service Jobly a confirmé l’envoi. Le suivi est disponible dans Mes candidatures.",
    "gmailNotice": "Le bouton envoie réellement l’email depuis ton compte Gmail et joint le CV préparé. Une connexion Gmail active et les contrôles de quota Jobly sont nécessaires.",
    "noEmail": "Ce canal n’est pas automatisable par email. J’IA ne simule pas l’envoi.",
    "listing": "Consulter l'annonce",
    "empty": "Aucun élément à afficher dans ce périmètre.",
    "open": "Ouvrir l'espace Jobly",
    "confirmSend": "Confirmer l’envoi réel de cette candidature",
    "via": "via ton compte Gmail ?",
    "to": "vers",
    "irreversible": "Le message sera envoyé avec le CV préparé en pièce jointe. Cet envoi ne pourra pas être annulé."
  },
  "en": {
    "today": "Present",
    "profile": "My profile and CV",
    "talent": "My talent profile",
    "headline": "Professional title missing",
    "skills": "Skills",
    "experience": "Experience",
    "educationCount": "Education",
    "work": "Work experience",
    "education": "Education",
    "closeEdit": "Close editing",
    "edit": "Edit here",
    "full": "Full profile",
    "cvs": "My CVs",
    "imported": "Imported CV",
    "uploading": "Saving CV…",
    "replace": "Replace PDF CV",
    "name": "Display name",
    "jobTitle": "Professional title",
    "location": "Location",
    "phone": "Phone",
    "summary": "Professional summary",
    "skillsInput": "Skills (comma separated)",
    "cancel": "Cancel",
    "saving": "Saving…",
    "save": "Save profile",
    "saved": "Profile saved in Jobly.",
    "saveError": "Could not save profile.",
    "cvSaved": "Original CV updated in Jobly.",
    "cvError": "Could not replace the CV.",
    "quiz": "J’IA questionnaire",
    "adaptive": "adaptive questions",
    "questions": "questions",
    "question": "Question",
    "of": "of",
    "continue": "Continue based on my answer",
    "validate": "Submit my answers",
    "quizError": "Could not save answers.",
    "disclaimer": "Optional exercise. The score is indicative, not a certification or hiring decision. Adaptive mode adjusts difficulty using a prepared question bank.",
    "sent": "Application sent",
    "prepared": "Application prepared — not sent yet",
    "channel": "Channel",
    "confirm": "to be confirmed",
    "recipient": "Recipient email",
    "subject": "Subject",
    "review": "Review and edit your letter before sending",
    "sendError": "Sending was not confirmed.",
    "sending": "Sending…",
    "send": "Review, confirm and send",
    "sentStatus": "Jobly confirmed sending. Track it in My applications.",
    "gmailNotice": "This button actually sends email from your Gmail account with the prepared CV attached. An active Gmail connection and Jobly quota checks are required.",
    "noEmail": "This channel cannot be automated by email. J’IA does not simulate sending.",
    "listing": "View listing",
    "empty": "No items to display in this scope.",
    "open": "Open Jobly workspace",
    "confirmSend": "Confirm actual sending of this application",
    "via": "via your Gmail account?",
    "to": "to",
    "irreversible": "The message will be sent with the prepared CV attached. This action cannot be undone."
  },
  "ar": {
    "today": "حتى الآن",
    "profile": "ملفي الشخصي وسيرتي الذاتية",
    "talent": "ملفي المهني",
    "headline": "المسمى المهني غير محدد",
    "skills": "المهارات",
    "experience": "الخبرات",
    "educationCount": "التعليم",
    "work": "الخبرة المهنية",
    "education": "التعليم",
    "closeEdit": "إغلاق التحرير",
    "edit": "تحرير هنا",
    "full": "الملف الكامل",
    "cvs": "سيري الذاتية",
    "imported": "السيرة الذاتية المستوردة",
    "uploading": "جارٍ حفظ السيرة الذاتية…",
    "replace": "استبدال السيرة الذاتية PDF",
    "name": "الاسم المعروض",
    "jobTitle": "المسمى المهني",
    "location": "الموقع",
    "phone": "الهاتف",
    "summary": "الملخص المهني",
    "skillsInput": "المهارات (مفصولة بفواصل)",
    "cancel": "إلغاء",
    "saving": "جارٍ الحفظ…",
    "save": "حفظ الملف الشخصي",
    "saved": "تم حفظ الملف في Jobly.",
    "saveError": "تعذر حفظ الملف الشخصي.",
    "cvSaved": "تم تحديث السيرة الأصلية في Jobly.",
    "cvError": "تعذر استبدال السيرة الذاتية.",
    "quiz": "استبيان J’IA",
    "adaptive": "أسئلة تكيفية",
    "questions": "أسئلة",
    "question": "السؤال",
    "of": "من",
    "continue": "متابعة بناءً على إجابتي",
    "validate": "إرسال إجاباتي",
    "quizError": "تعذر حفظ الإجابات.",
    "disclaimer": "تمرين اختياري. النتيجة استرشادية وليست شهادة أو قرار توظيف. يضبط الوضع التكيفي الصعوبة ضمن مجموعة أسئلة معدة.",
    "sent": "تم إرسال الطلب",
    "prepared": "تم إعداد الطلب ولم يُرسل بعد",
    "channel": "القناة",
    "confirm": "بانتظار التأكيد",
    "recipient": "بريد المستلم",
    "subject": "الموضوع",
    "review": "راجع رسالتك وعدّلها قبل الإرسال",
    "sendError": "لم يتم تأكيد الإرسال.",
    "sending": "جارٍ الإرسال…",
    "send": "مراجعة وتأكيد وإرسال",
    "sentStatus": "أكدت Jobly الإرسال. يمكنك المتابعة في طلباتي.",
    "gmailNotice": "يرسل الزر البريد فعليًا من حساب Gmail مع السيرة المعدة. يلزم اتصال Gmail نشط والتحقق من حصة Jobly.",
    "noEmail": "لا يمكن أتمتة هذه القناة بالبريد. لا تحاكي J’IA الإرسال.",
    "listing": "عرض الإعلان",
    "empty": "لا توجد عناصر للعرض في هذا النطاق.",
    "open": "فتح مساحة Jobly",
    "confirmSend": "تأكيد الإرسال الفعلي لهذا الطلب",
    "via": "عبر حساب Gmail الخاص بك؟",
    "to": "إلى",
    "irreversible": "ستُرسل الرسالة مع السيرة المعدة مرفقة. لا يمكن التراجع عن الإرسال."
  },
  "pt": {
    "today": "Atual",
    "profile": "O meu perfil e CV",
    "talent": "O meu perfil profissional",
    "headline": "Título profissional por preencher",
    "skills": "Competências",
    "experience": "Experiências",
    "educationCount": "Formações",
    "work": "Experiência profissional",
    "education": "Formação",
    "closeEdit": "Fechar edição",
    "edit": "Editar aqui",
    "full": "Perfil completo",
    "cvs": "Os meus CV",
    "imported": "CV importado",
    "uploading": "A guardar CV…",
    "replace": "Substituir CV PDF",
    "name": "Nome apresentado",
    "jobTitle": "Título profissional",
    "location": "Localização",
    "phone": "Telefone",
    "summary": "Resumo profissional",
    "skillsInput": "Competências (separadas por vírgulas)",
    "cancel": "Cancelar",
    "saving": "A guardar…",
    "save": "Guardar perfil",
    "saved": "Perfil guardado na Jobly.",
    "saveError": "Não foi possível guardar o perfil.",
    "cvSaved": "CV original atualizado na Jobly.",
    "cvError": "Não foi possível substituir o CV.",
    "quiz": "Questionário J’IA",
    "adaptive": "perguntas adaptativas",
    "questions": "perguntas",
    "question": "Pergunta",
    "of": "de",
    "continue": "Continuar com base na minha resposta",
    "validate": "Validar as minhas respostas",
    "quizError": "Não foi possível guardar as respostas.",
    "disclaimer": "Exercício facultativo. A pontuação é indicativa, não uma certificação ou decisão de recrutamento. O modo adaptativo ajusta a dificuldade num banco de perguntas preparado.",
    "sent": "Candidatura enviada",
    "prepared": "Candidatura preparada — ainda não enviada",
    "channel": "Canal",
    "confirm": "a confirmar",
    "recipient": "E-mail do destinatário",
    "subject": "Assunto",
    "review": "Revê e ajusta a carta antes do envio",
    "sendError": "O envio não foi confirmado.",
    "sending": "A enviar…",
    "send": "Rever, confirmar e enviar",
    "sentStatus": "A Jobly confirmou o envio. Acompanha em As minhas candidaturas.",
    "gmailNotice": "O botão envia efetivamente o e-mail da tua conta Gmail com o CV preparado em anexo. É necessária uma ligação Gmail ativa e a verificação da quota Jobly.",
    "noEmail": "Este canal não pode ser automatizado por e-mail. A J’IA não simula o envio.",
    "listing": "Consultar anúncio",
    "empty": "Nenhum elemento a apresentar neste âmbito.",
    "open": "Abrir espaço Jobly",
    "confirmSend": "Confirmar o envio real desta candidatura",
    "via": "através da tua conta Gmail?",
    "to": "para",
    "irreversible": "A mensagem será enviada com o CV preparado em anexo. Este envio não pode ser anulado."
  },
  "es": {
    "today": "Actualidad",
    "profile": "Mi perfil y CV",
    "talent": "Mi perfil profesional",
    "headline": "Título profesional pendiente",
    "skills": "Competencias",
    "experience": "Experiencias",
    "educationCount": "Formación",
    "work": "Experiencia profesional",
    "education": "Formación",
    "closeEdit": "Cerrar edición",
    "edit": "Editar aquí",
    "full": "Perfil completo",
    "cvs": "Mis CV",
    "imported": "CV importado",
    "uploading": "Guardando CV…",
    "replace": "Reemplazar CV PDF",
    "name": "Nombre visible",
    "jobTitle": "Título profesional",
    "location": "Ubicación",
    "phone": "Teléfono",
    "summary": "Resumen profesional",
    "skillsInput": "Competencias (separadas por comas)",
    "cancel": "Cancelar",
    "saving": "Guardando…",
    "save": "Guardar perfil",
    "saved": "Perfil guardado en Jobly.",
    "saveError": "No se pudo guardar el perfil.",
    "cvSaved": "CV original actualizado en Jobly.",
    "cvError": "No se pudo reemplazar el CV.",
    "quiz": "Cuestionario J’IA",
    "adaptive": "preguntas adaptativas",
    "questions": "preguntas",
    "question": "Pregunta",
    "of": "de",
    "continue": "Continuar según mi respuesta",
    "validate": "Validar mis respuestas",
    "quizError": "No se pudieron guardar las respuestas.",
    "disclaimer": "Ejercicio opcional. La puntuación es orientativa, no una certificación ni una decisión de contratación. El modo adaptativo ajusta la dificultad en un banco de preguntas preparado.",
    "sent": "Solicitud enviada",
    "prepared": "Solicitud preparada — aún no enviada",
    "channel": "Canal",
    "confirm": "por confirmar",
    "recipient": "Correo del destinatario",
    "subject": "Asunto",
    "review": "Revisa y ajusta tu carta antes de enviarla",
    "sendError": "No se confirmó el envío.",
    "sending": "Enviando…",
    "send": "Revisar, confirmar y enviar",
    "sentStatus": "Jobly confirmó el envío. Sigue el estado en Mis candidaturas.",
    "gmailNotice": "El botón envía realmente el correo desde tu cuenta Gmail con el CV preparado adjunto. Se requiere conexión activa a Gmail y controles de cuota de Jobly.",
    "noEmail": "Este canal no se puede automatizar por correo. J’IA no simula el envío.",
    "listing": "Consultar anuncio",
    "empty": "No hay elementos que mostrar en este ámbito.",
    "open": "Abrir espacio Jobly",
    "confirmSend": "Confirmar el envío real de esta solicitud",
    "via": "desde tu cuenta Gmail?",
    "to": "a",
    "irreversible": "El mensaje se enviará con el CV preparado adjunto. El envío no se puede deshacer."
  },
  "sw": {
    "today": "Hadi sasa",
    "profile": "Wasifu na CV yangu",
    "talent": "Wasifu wangu wa kazi",
    "headline": "Cheo cha kazi hakijajazwa",
    "skills": "Ujuzi",
    "experience": "Uzoefu",
    "educationCount": "Elimu",
    "work": "Uzoefu wa kazi",
    "education": "Elimu",
    "closeEdit": "Funga uhariri",
    "edit": "Hariri hapa",
    "full": "Wasifu kamili",
    "cvs": "CV zangu",
    "imported": "CV iliyoingizwa",
    "uploading": "Inahifadhi CV…",
    "replace": "Badilisha CV ya PDF",
    "name": "Jina linaloonekana",
    "jobTitle": "Cheo cha kazi",
    "location": "Mahali",
    "phone": "Simu",
    "summary": "Muhtasari wa kazi",
    "skillsInput": "Ujuzi (tenganisha kwa koma)",
    "cancel": "Ghairi",
    "saving": "Inahifadhi…",
    "save": "Hifadhi wasifu",
    "saved": "Wasifu umehifadhiwa kwenye Jobly.",
    "saveError": "Imeshindikana kuhifadhi wasifu.",
    "cvSaved": "CV asili imesasishwa kwenye Jobly.",
    "cvError": "Imeshindikana kubadilisha CV.",
    "quiz": "Dodoso la J’IA",
    "adaptive": "maswali yanayobadilika",
    "questions": "maswali",
    "question": "Swali",
    "of": "kati ya",
    "continue": "Endelea kulingana na jibu langu",
    "validate": "Wasilisha majibu yangu",
    "quizError": "Imeshindikana kuhifadhi majibu.",
    "disclaimer": "Zoezi la hiari. Alama ni ya mwongozo, si cheti wala uamuzi wa kuajiri. Hali badilifu hurekebisha ugumu kwa kutumia maswali yaliyotayarishwa.",
    "sent": "Ombi limetumwa",
    "prepared": "Ombi limeandaliwa — bado halijatumwa",
    "channel": "Njia",
    "confirm": "ithibitishwe",
    "recipient": "Barua pepe ya mpokeaji",
    "subject": "Mada",
    "review": "Kagua na hariri barua kabla ya kutuma",
    "sendError": "Utumaji haujathibitishwa.",
    "sending": "Inatuma…",
    "send": "Kagua, thibitisha na tuma",
    "sentStatus": "Jobly imethibitisha utumaji. Fuatilia kwenye Maombi yangu.",
    "gmailNotice": "Kitufe hutuma barua halisi kutoka Gmail yako pamoja na CV iliyoandaliwa. Muunganisho hai wa Gmail na ukaguzi wa kiwango cha Jobly unahitajika.",
    "noEmail": "Njia hii haiwezi kuendeshwa kiotomatiki kwa barua pepe. J’IA haiigizi utumaji.",
    "listing": "Tazama tangazo",
    "empty": "Hakuna vipengele vya kuonyesha katika sehemu hii.",
    "open": "Fungua nafasi ya Jobly",
    "confirmSend": "Thibitisha utumaji halisi wa ombi hili",
    "via": "kupitia akaunti yako ya Gmail?",
    "to": "kwa",
    "irreversible": "Ujumbe utatumwa pamoja na CV iliyoandaliwa. Utumaji huu hauwezi kutenguliwa."
  }
} as const;

function cvDateRange(startDate: string | null, endDate: string | null, today: string) {
  const year = (value: string | null) => {
    if (!value) return "";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "" : String(date.getFullYear());
  };
  const start = year(startDate);
  const end = year(endDate) || (start ? today : "");
  return [start, end].filter(Boolean).join(" — ");
}

function ProfileBlock({ block, messageId, onNavigate, onSaveProfile, onUploadCv, variationIndex }: {
  block: Extract<JiaWorkspaceBlock, { kind: "profile" }>;
  messageId: string;
  onNavigate: Props["onNavigate"];
  onSaveProfile: Props["onSaveProfile"];
  onUploadCv: Props["onUploadCv"];
  variationIndex: number;
}) {
  const {displayLanguage,locale}=useI18n();
  const copy=WORKSPACE_DETAIL_COPY[displayLanguage];
  const presentation = JIA_DOCUMENT_PRESENTATIONS[variationIndex % JIA_DOCUMENT_PRESENTATIONS.length];
  const completion = [
    Boolean(block.displayName), Boolean(block.headline), Boolean(block.summary),
    block.skills.length > 0, block.experienceCount > 0, block.educationCount > 0,
  ].filter(Boolean).length;
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [draft, setDraft] = useState({
    displayName: block.displayName,
    phone: block.phone || "",
    headline: block.headline,
    summary: block.summary,
    location: block.location || "",
    skills: block.skills.join(", "),
  });

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      await onSaveProfile({
        messageId,
        displayName: draft.displayName.trim(),
        phone: draft.phone.trim(),
        headline: draft.headline.trim(),
        summary: draft.summary.trim(),
        location: draft.location.trim(),
        skills: [...new Set(draft.skills.split(/[,;\r\n]+/).map((item) => item.trim()).filter(Boolean))].slice(0, 30),
      });
      setEditing(false);
      setSuccess(copy.saved);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : copy.saveError);
    } finally {
      setSaving(false);
    }
  }

  async function uploadCv(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || uploading) return;
    setUploading(true);
    setError("");
    setSuccess("");
    try {
      const saved = await onUploadCv({ messageId, file });
      if (saved) setSuccess(copy.cvSaved);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : copy.cvError);
    } finally {
      setUploading(false);
    }
  }

  return (
    <section className="mt-3 space-y-3" aria-label={copy.profile}>
      <div className={surface + " flex flex-col " + (presentation.density === "airy" ? "gap-4 p-4" : presentation.density === "compact" ? "gap-2 p-2.5" : "gap-3 p-3.5") + " " + (presentation.structure === "minimal" ? "shadow-none border-slate-200" : presentation.structure === "showcase" ? "border-t-4 border-t-[#FFD21A] shadow-[0_16px_40px_rgba(18,100,235,.09)]" : presentation.structure === "dossier" ? "border-2 border-double border-[#C7D5E8]" : presentation.structure === "timeline" ? "border-l-4 border-l-[#1264EB]" : presentation.structure === "editorial" ? "rounded-[28px]" : "")}
        data-jia-document-presentation={presentation.id}
        data-jia-document-structure={presentation.structure}
        style={{ borderRadius: presentation.structure === "minimal" ? 12 : presentation.structure === "showcase" ? 28 : 20, display: "flex", flexDirection: "column" }}>
        <div className="flex items-center gap-2">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-[#FFF4BE] text-[#775900]"><UserRound size={17}/></div>
          <div className="min-w-0">
            <p className="text-[#10233F] font-extrabold" style={{ fontSize: `${12 * presentation.headingScale}px` }}>{block.displayName || copy.talent}</p>
            <p className="truncate text-[10px] text-[#718198]">{block.headline || copy.headline}</p>
          </div>
          <span className="ml-auto shrink-0 text-[10px] font-black text-[#1264EB]">{Math.round(completion / 6 * 100).toLocaleString(locale)} %</span>
        </div>
        {block.summary && <p style={{ order: presentation.sectionOrder.indexOf("summary") + 1 }} className="mt-3 line-clamp-4 text-[11px] leading-5 text-[#52637A]">{block.summary}</p>}
        {(block.location || block.phone || block.email) && (
          <p className="mt-2 break-words text-[10px] text-[#718198]">
            {[block.location, block.phone, block.email].filter(Boolean).join(" · ")}
          </p>
        )}
        <div className={`mt-3 grid gap-2 text-center ${presentation.columns === 2 ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-3"}`}>
          <div className="rounded-xl bg-[#F3F7FC] p-2"><p className="text-[16px] font-black text-[#1264EB]">{block.skills.length.toLocaleString(locale)}</p><p className="text-[9px] font-bold text-[#718198]">{copy.skills}</p></div>
          <div className="rounded-xl bg-[#F3F7FC] p-2"><p className="text-[16px] font-black text-[#1264EB]">{block.experienceCount.toLocaleString(locale)}</p><p className="text-[9px] font-bold text-[#718198]">{copy.experience}</p></div>
          <div className="rounded-xl bg-[#F3F7FC] p-2"><p className="text-[16px] font-black text-[#1264EB]">{block.educationCount.toLocaleString(locale)}</p><p className="text-[9px] font-bold text-[#718198]">{copy.educationCount}</p></div>
        </div>
        {block.skills.length > 0 && <div style={{ order: presentation.sectionOrder.indexOf("skills") + 1 }} className="mt-3 flex flex-wrap gap-1.5">{block.skills.slice(0, 8).map((skill) => <span key={skill} className="rounded-full bg-[#EAF3FF] px-2.5 py-1 text-[9px] font-bold text-[#315B92]">{skill}</span>)}</div>}
        {block.experiences.length > 0 && (
          <div style={{ order: presentation.sectionOrder.indexOf("experience") + 1 }} className={`mt-4 border-t border-[#E8EEF5] pt-3 ${presentation.columns === 2 ? "sm:col-span-1" : ""}`}>
            <p className="text-[9px] font-black uppercase tracking-[.13em] text-[#6B7C92]">{copy.work}</p>
            <div className="mt-2 space-y-3">
              {block.experiences.slice(0, 3).map((item, index) => (
                <article key={item.title + ":" + item.company + ":" + index}>
                  <div className="flex flex-col items-start justify-between gap-1 sm:flex-row sm:items-start sm:gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-extrabold text-[#173A6B]">{item.title || copy.work}</p>
                      <p className="text-[10px] text-[#6B7C92]">{item.company}</p>
                    </div>
                    {cvDateRange(item.startDate, item.endDate, copy.today) && <span className="text-[9px] font-semibold text-[#8492A5] sm:shrink-0">{cvDateRange(item.startDate, item.endDate, copy.today)}</span>}
                  </div>
                  {item.description && <p className="mt-1 line-clamp-2 text-[10px] leading-4 text-[#64758B]">{item.description}</p>}
                </article>
              ))}
            </div>
          </div>
        )}
        {block.education.length > 0 && (
          <div style={{ order: presentation.sectionOrder.indexOf("education") + 1 }} className={`mt-4 border-t border-[#E8EEF5] pt-3 ${presentation.columns === 2 ? "sm:col-span-1" : ""}`}>
            <p className="text-[9px] font-black uppercase tracking-[.13em] text-[#6B7C92]">{copy.education}</p>
            <div className="mt-2 space-y-2.5">
              {block.education.slice(0, 3).map((item, index) => (
                <article key={item.institution + ":" + index}>
                  <p className="text-[11px] font-extrabold text-[#173A6B]">{[item.degree, item.field].filter(Boolean).join(" · ") || copy.education}</p>
                  <div className="flex flex-col items-start justify-between gap-1 sm:flex-row sm:items-center sm:gap-2">
                    <p className="text-[10px] text-[#6B7C92]">{item.institution}</p>
                    {cvDateRange(item.startDate, item.endDate, copy.today) && <span className="text-[9px] font-semibold text-[#8492A5] sm:shrink-0">{cvDateRange(item.startDate, item.endDate, copy.today)}</span>}
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={primary} onClick={() => { setEditing((value) => !value); setError(""); setSuccess(""); }}>
            {editing ? copy.closeEdit : copy.edit} <ArrowUpRight size={13}/>
          </button>
          <button type="button" className={secondary} onClick={() => onNavigate("/talent/profile")}>{copy.full} <ArrowUpRight size={13}/></button>
          <button type="button" className={secondary} onClick={() => onNavigate("/talent/cvs")}>{copy.cvs} <FileText size={13}/></button>
          {block.cvOriginalUrl && <a href={block.cvOriginalUrl} target="_blank" rel="noopener noreferrer" className={secondary}>{copy.imported} <ArrowUpRight size={13}/></a>}
          <label className={secondary + " cursor-pointer " + (uploading ? "pointer-events-none opacity-50" : "")}>
            {uploading ? copy.uploading : copy.replace}
            <input type="file" accept="application/pdf,.pdf" className="sr-only" disabled={uploading} onChange={(event) => void uploadCv(event)}/>
          </label>
        </div>
        {editing && (
          <form onSubmit={(event) => void saveProfile(event)} className="mt-4 space-y-2.5 rounded-2xl border border-[#DCE6F2] bg-[#F8FAFD] p-3">
            <label className="block text-[10px] font-bold text-[#52637A]">
              {copy.name}
              <input value={draft.displayName} onChange={(event) => setDraft((current) => ({ ...current, displayName: event.target.value }))} maxLength={120} className="mt-1 min-h-10 w-full rounded-xl border border-[#DCE5F0] bg-white px-3 text-[12px] text-[#10233F] outline-none focus:border-[#1264EB]"/>
            </label>
            <label className="block text-[10px] font-bold text-[#52637A]">
              {copy.jobTitle}
              <input value={draft.headline} onChange={(event) => setDraft((current) => ({ ...current, headline: event.target.value }))} maxLength={180} className="mt-1 min-h-10 w-full rounded-xl border border-[#DCE5F0] bg-white px-3 text-[12px] text-[#10233F] outline-none focus:border-[#1264EB]"/>
            </label>
            <label className="block text-[10px] font-bold text-[#52637A]">
              {copy.location}
              <input value={draft.location} onChange={(event) => setDraft((current) => ({ ...current, location: event.target.value }))} maxLength={120} className="mt-1 min-h-10 w-full rounded-xl border border-[#DCE5F0] bg-white px-3 text-[12px] text-[#10233F] outline-none focus:border-[#1264EB]"/>
            </label>
            <label className="block text-[10px] font-bold text-[#52637A]">
              {copy.phone}
              <input value={draft.phone} onChange={(event) => setDraft((current) => ({ ...current, phone: event.target.value }))} maxLength={40} className="mt-1 min-h-10 w-full rounded-xl border border-[#DCE5F0] bg-white px-3 text-[12px] text-[#10233F] outline-none focus:border-[#1264EB]"/>
            </label>
            <label className="block text-[10px] font-bold text-[#52637A]">
              {copy.summary}
              <textarea value={draft.summary} onChange={(event) => setDraft((current) => ({ ...current, summary: event.target.value }))} maxLength={4000} rows={5} className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-white p-3 text-[11px] leading-5 text-[#10233F] outline-none focus:border-[#1264EB]"/>
            </label>
            <label className="block text-[10px] font-bold text-[#52637A]">
              {copy.skillsInput}
              <input value={draft.skills} onChange={(event) => setDraft((current) => ({ ...current, skills: event.target.value }))} maxLength={1200} className="mt-1 min-h-10 w-full rounded-xl border border-[#DCE5F0] bg-white px-3 text-[12px] text-[#10233F] outline-none focus:border-[#1264EB]"/>
            </label>
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" className={secondary} disabled={saving} onClick={() => setEditing(false)}>{copy.cancel}</button>
              <button type="submit" className={primary} disabled={saving}>{saving ? copy.saving : copy.save}</button>
            </div>
          </form>
        )}
        {error && <p role="alert" className="mt-2 rounded-xl bg-[#FFF4E8] p-3 text-[10px] text-[#92520C]">{error}</p>}
        {success && <p role="status" className="mt-2 rounded-xl bg-[#EFF9F2] p-3 text-[10px] font-bold text-[#17613B]">{success}</p>}
      </div>
    </section>
  );
}

function QuestionnaireBlock({ block, messageId, onSubmitAssessment, onUpdateWorkspace, variationIndex }: {
  block: Extract<JiaWorkspaceBlock, { kind: "questionnaire" }>;
  messageId: string;
  onSubmitAssessment: Props["onSubmitAssessment"];
  onUpdateWorkspace: Props["onUpdateWorkspace"];
  variationIndex: number;
}) {
  const {displayLanguage}=useI18n();
  const copy=WORKSPACE_DETAIL_COPY[displayLanguage];
  const presentation = JIA_QUESTION_PRESENTATIONS[variationIndex % JIA_QUESTION_PRESENTATIONS.length];
  const [answers, setAnswers] = useState<Record<string, number>>(block.answers || {});
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState("");
  const asked = block.adaptive ? (block.askedQuestionIndexes?.length ? block.askedQuestionIndexes : [0]) : block.questions.map((_, index) => index);
  const currentIndex = block.currentQuestionIndex ?? asked[asked.length - 1] ?? 0;
  const currentQuestion = block.questions[currentIndex];
  const currentAnswered = answers[String(currentIndex)] !== undefined;
  const complete = block.adaptive
    ? asked.length >= (block.maxQuestions || 5) && asked.every((index) => answers[String(index)] !== undefined)
    : block.questions.length > 0 && block.questions.every((_, index) => answers[String(index)] !== undefined);
  const usedIndexes = block.adaptive ? asked : block.questions.map((_, index) => index);
  const computedScore = usedIndexes.length
    ? Math.round(usedIndexes.reduce((score, index) => score + (answers[String(index)] === block.questions[index].correctIndex ? 1 : 0), 0) / usedIndexes.length * 100)
    : 0;

  function updateAnswers(nextAnswers: Record<string, number>) {
    setAnswers(nextAnswers);
    onUpdateWorkspace(messageId, { ...block, answers: nextAnswers });
  }

  function continueAdaptive() {
    if (!block.adaptive || !currentAnswered || complete || block.result) return;
    const currentIsCorrect = answers[String(currentIndex)] === currentQuestion.correctIndex;
    const currentDifficulty = currentQuestion.difficulty || block.currentDifficulty || 1;
    const targetDifficulty = Math.min(3, Math.max(1, currentDifficulty + (currentIsCorrect ? 1 : -1))) as 1 | 2 | 3;
    const nextIndex = block.questions.findIndex((question, index) =>
      !asked.includes(index) && (question.difficulty || 1) === targetDifficulty
    );
    const fallbackIndex = block.questions.findIndex((_, index) => !asked.includes(index));
    const chosenIndex = nextIndex >= 0 ? nextIndex : fallbackIndex;
    if (chosenIndex < 0) return;
    onUpdateWorkspace(messageId, {
      ...block,
      answers,
      currentQuestionIndex: chosenIndex,
      currentDifficulty: targetDifficulty,
      askedQuestionIndexes: [...asked, chosenIndex],
    });
  }

  async function submit() {
    if (!complete || submitting || block.result) return;
    setSubmitting(true);
    setLocalError("");
    const answerMap = Object.fromEntries(usedIndexes.map((index) => [
      String(index + 1),
      block.questions[index].choices[answers[String(index)]] || "",
    ]));
    const resultSummary = "Résultat indicatif : " + computedScore + "/100 sur " + block.competency + ". Parcours " + (block.adaptive ? "adaptatif" : "standard") + ", non certifiant.";
    try {
      await onSubmitAssessment({ messageId, assessmentId: block.assessmentId, answers: answerMap, score: computedScore, resultSummary });
    } catch (error) {
      setLocalError(error instanceof Error ? error.message : copy.quizError);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className={`mt-3 space-y-3 ${presentation.density === "airy" ? "space-y-4" : presentation.density === "compact" ? "text-[.96em]" : ""}`} aria-label={copy.quiz}
      data-jia-question-presentation={presentation.id}
      data-jia-question-arrangement={presentation.arrangement}>
      <div className="rounded-2xl border border-[#F1D88B] bg-gradient-to-br from-[#FFFBEB] to-white p-3.5">
        <div className="flex min-w-0 items-center gap-2">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#FFD21A] text-[#594300]"><ClipboardCheck size={17}/></div>
          <div className="min-w-0"><p className="break-words text-[12px] font-extrabold text-[#10233F]">{block.title}</p><p className="text-[10px] font-semibold text-[#8A6A10]">{block.adaptive ? (asked.length + "/" + (block.maxQuestions || 5) + " " + copy.adaptive) : (block.questions.length + " " + copy.questions)} · {block.competency}</p></div>
        </div>
        <p className="mt-2 text-[10px] leading-5 text-[#6B5A2A]">{block.objective}</p>
      </div>
      {(block.adaptive ? [currentIndex] : block.questions.map((_, index) => index)).map((index) => {
        const question = block.questions[index];
        return (
        <fieldset key={block.assessmentId + ":" + index}
          data-jia-question-arrangement={presentation.arrangement}
          className={`rounded-xl border border-[#E3EAF3] bg-white p-3 ${presentation.arrangement === "stepper" ? "border-l-4 border-l-[#1264EB]" : presentation.arrangement === "focus" ? "shadow-[0_12px_28px_rgba(18,100,235,.08)]" : presentation.arrangement === "scenario" ? "rounded-[26px] border-[#F1D88B]" : presentation.arrangement === "matrix" ? "border-2" : presentation.arrangement === "rail" ? "border-r-4 border-r-[#FFD21A]" : presentation.arrangement === "tiles" ? "bg-[#F8FAFD]" : ""}`}
          disabled={Boolean(block.result) || submitting}>
          <legend className="px-1 text-[11px] font-extrabold leading-5 text-[#173A6B]">
            {presentation.showQuestionNumber ? (index + 1) + ". " : ""}{question.prompt}
          </legend>
          {presentation.showProgress && <p className="mt-1 text-[9px] font-bold text-[#8795A8]">{copy.question} {asked.indexOf(index) + 1} {copy.of} {block.adaptive ? (block.maxQuestions || 5) : block.questions.length}</p>}
          <div className={`mt-2 grid gap-1.5 ${presentation.columns === 1 ? "grid-cols-1" : presentation.columns === 2 ? "grid-cols-1 sm:grid-cols-2" : presentation.columns === 3 ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-2 sm:grid-cols-4"}`}>
            {question.choices.map((choice, choiceIndex) => {
              const selected = answers[String(index)] === choiceIndex;
              const correct = block.result && choiceIndex === question.correctIndex;
              const optionClass = correct
                ? "border-[#8BC9A6] bg-[#EFF9F2] text-[#17613B]"
                : selected
                  ? "border-[#1264EB] bg-[#EEF5FF] text-[#173A6B]"
                  : "border-[#EDF1F6] text-[#52637A] hover:border-[#B9CBE2]";
              return (
                <label key={choice} className={`flex min-h-11 min-w-0 cursor-pointer items-start gap-2.5 border px-3 py-3 text-[10px] leading-4 transition ${presentation.optionShape === "pill" ? "rounded-full" : presentation.optionShape === "tile" ? "rounded-xl text-center" : presentation.optionShape === "numbered" ? "rounded-md" : presentation.optionShape === "row" ? "rounded-md" : "rounded-lg"} ${optionClass}`}>
                  <input type="radio" name={block.assessmentId + ":" + index} className="mt-0.5 accent-[#1264EB]" checked={selected} onChange={() => {
                    const nextAnswers = { ...answers, [String(index)]: choiceIndex };
                    setAnswers(nextAnswers);
                    onUpdateWorkspace(messageId, { ...block, answers: nextAnswers });
                  }}/>
                  {presentation.optionShape === "numbered" && <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#EAF3FF] text-[9px] font-black text-[#315B92]">{choiceIndex + 1}</span>}
                  <span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]">{choice}</span>
                  {correct && <CheckCircle2 size={13}/>}
                </label>
              );
            })}
          </div>
          {block.result && <p className="mt-2 text-[10px] leading-4 text-[#58708C]">{question.explanation}</p>}
        </fieldset>
        );
      })}
      {block.error && <p role="alert" className="rounded-xl bg-[#FFF4E8] p-3 text-[10px] text-[#92520C]">{block.error}</p>}
      {localError && <p role="alert" className="rounded-xl bg-[#FFF4E8] p-3 text-[10px] text-[#92520C]">{localError}</p>}
      {block.result ? (
        <div className="rounded-xl border border-[#B8DEC8] bg-[#F0FAF4] p-3">
          <p className="text-[15px] font-black text-[#17613B]">{block.result.score}/100</p>
          <p className="mt-1 text-[10px] leading-5 text-[#3E7056]">{block.result.summary}</p>
        </div>
      ) : block.adaptive && !complete ? (
        <button type="button" className={primary} disabled={!currentAnswered || submitting} onClick={continueAdaptive}>
          {copy.continue}
        </button>
      ) : (
        <button type="button" className={primary} disabled={!complete || submitting} onClick={() => void submit()}>
          {submitting ? <RefreshCw size={13} className="animate-spin"/> : <CheckCircle2 size={13}/>}
          {copy.validate}
        </button>
      )}
      <p className="text-[9px] leading-4 text-[#8492A5]">{copy.disclaimer}</p>
    </section>
  );
}

function PreparedApplicationBlock({ block, messageId, onSubmitApplication, onUpdateWorkspace }: {
  block: Extract<JiaWorkspaceBlock, { kind: "prepared-application" }>;
  messageId: string;
  onSubmitApplication: Props["onSubmitApplication"];
  onUpdateWorkspace: Props["onUpdateWorkspace"];
}) {
  const {displayLanguage}=useI18n();
  const copy=WORKSPACE_DETAIL_COPY[displayLanguage];
  const [letter, setLetter] = useState(block.letter);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(Boolean(block.submitted));
  const [error, setError] = useState("");

  async function submit() {
    if (sending || sent || !block.applicationId || !letter.trim()) return;
    const recipient = block.email ? " " + copy.to + " " + block.email : "";
    const confirmed = window.confirm(
      copy.confirmSend + recipient + " " + copy.via + "\n\n" +
      copy.irreversible
    );
    if (!confirmed) return;
    setSending(true);
    setError("");
    try {
      await onSubmitApplication({ messageId, applicationId: block.applicationId, letter });
      setSent(true);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : copy.sendError);
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="mt-3 rounded-2xl border border-[#B8DEC8] bg-[#F3FAF6] p-3.5">
      <div className="flex items-center gap-2">
        <CheckCircle2 size={17} className="text-[#187443]"/>
        <p className="text-[12px] font-extrabold text-[#17613B]">{sent ? copy.sent : copy.prepared}</p>
      </div>
      <p className="mt-2 text-[10px] text-[#456C57]">{copy.channel} : {block.channel || copy.confirm}</p>
      {block.email && <p className="mt-1 break-all text-[10px] text-[#456C57]">{copy.recipient} : {block.email}</p>}
      {block.phone && <p className="mt-1 text-[10px] text-[#456C57]">{copy.phone} : {block.phone}</p>}
      {block.subject && <p className="mt-2 text-[11px] font-bold text-[#173A6B]">{copy.subject} : {block.subject}</p>}
      {block.letter && (
        <label className="mt-2 block text-[10px] font-bold text-[#456C57]">
          {copy.review}
          <textarea
            value={letter}
            onChange={(event) => {
              const nextLetter = event.target.value;
              setLetter(nextLetter);
              onUpdateWorkspace(messageId, { ...block, letter: nextLetter });
            }}
            disabled={sending || sent}
            rows={7}
            maxLength={30000}
            className="mt-1 max-h-64 w-full rounded-xl border border-[#DCE9E0] bg-white p-3 text-[10px] font-normal leading-5 text-[#40566C] outline-none focus:border-[#1264EB] disabled:opacity-70"
          />
        </label>
      )}
      {block.warnings.length > 0 && (
        <ul className="mt-2 list-disc space-y-1 pl-4 text-[9px] text-[#8A5A20]">
          {block.warnings.map((warning, index) => <li key={index}>{warning}</li>)}
        </ul>
      )}
      {error && <p role="alert" className="mt-2 rounded-xl bg-[#FFF4E8] p-3 text-[10px] text-[#92520C]">{error}</p>}
      {sent ? (
        <p role="status" className="mt-3 rounded-xl bg-white p-3 text-[10px] font-bold text-[#17613B]">
          {copy.sentStatus}
        </p>
      ) : block.channel.toUpperCase() === "EMAIL" && block.applicationId ? (
        <div className="mt-3 space-y-2">
          <p className="text-[9px] leading-4 text-[#8A5A20]">
            {copy.gmailNotice}
          </p>
          <button type="button" className={primary} disabled={sending || !letter.trim()} onClick={() => void submit()}>
            {sending ? <RefreshCw size={13} className="animate-spin"/> : <CheckCircle2 size={13}/>}
            {sending ? copy.sending : copy.send}
          </button>
        </div>
      ) : (
        <p className="mt-3 text-[10px] leading-5 text-[#6B7C92]">
          {copy.noEmail}
        </p>
      )}
      {block.sourceUrl && /^https?:\/\//i.test(block.sourceUrl) && (
        <a href={block.sourceUrl} target="_blank" rel="noopener noreferrer" className={secondary + " mt-3"}>
          {copy.listing} <ArrowUpRight size={13}/>
        </a>
      )}
    </section>
  );
}

function BusinessSummaryBlock({ block, onNavigate }: { block: Extract<JiaWorkspaceBlock, { kind: "business-summary" }>; onNavigate: Props["onNavigate"] }) {
  const {displayLanguage,locale}=useI18n();
  const copy=WORKSPACE_DETAIL_COPY[displayLanguage];
  return (
    <section className="mt-3 space-y-2.5" aria-label={block.title}>
      <div className={surface}>
        <p className="text-[9px] font-black uppercase tracking-[.14em] text-[#6B7C92]">{block.title}</p>
        <div className="mt-2 flex items-end justify-between gap-3">
          <p className="text-[11px] font-bold text-[#52637A]">{block.metricLabel}</p>
          <p className="text-[25px] font-black tabular-nums text-[#1264EB]">{block.metric.toLocaleString(locale)}</p>
        </div>
      </div>
      {block.items.length === 0 ? <div className={surface}><p className="text-[11px] font-bold text-[#173A6B]">{copy.empty}</p></div> : block.items.map((item) => (
        <article key={item.id} className={surface}>
          <div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0 flex-1"><p className="break-words text-[11px] font-extrabold text-[#173A6B]">{item.title}</p>{item.subtitle && <p className="mt-0.5 break-words text-[10px] text-[#6B7C92]">{item.subtitle}</p>}</div>
          {item.status && <span className="max-w-[42%] shrink-0 whitespace-normal break-words rounded-full bg-[#F1F5FA] px-2 py-1 text-right text-[9px] font-bold text-[#52637A]">{item.status}</span>}</div>
          {item.detail && <p className="mt-2 text-[10px] leading-4 text-[#64758B]">{item.detail}</p>}
        </article>
      ))}
      {block.note && <p className="text-[9px] leading-4 text-[#8492A5]">{block.note}</p>}
      <button type="button" className={primary} onClick={() => onNavigate(block.href)}>{block.hrefLabel} <ArrowUpRight size={13}/></button>
    </section>
  );
}

export default function JiaWorkspaceBlocks({ block, messageId, onPrepareApplication, onNavigate, onSaveProfile, onUploadCv, onUpdateWorkspace, onSubmitAssessment, onSubmitApplication, variationIndex }: Props) {
  const {displayLanguage}=useI18n();
  const copy=WORKSPACE_DETAIL_COPY[displayLanguage];
  if (block.kind === "offers") return <OffersBlock block={block} onPrepareApplication={onPrepareApplication} onNavigate={onNavigate} variationIndex={variationIndex}/>;
  if (block.kind === "applications") return <ApplicationsBlock block={block}/>;
  if (block.kind === "profile") return <ProfileBlock block={block} messageId={messageId} onNavigate={onNavigate} onSaveProfile={onSaveProfile} onUploadCv={onUploadCv} variationIndex={variationIndex}/>;
  if (block.kind === "questionnaire") return <QuestionnaireBlock block={block} messageId={messageId} onSubmitAssessment={onSubmitAssessment} onUpdateWorkspace={onUpdateWorkspace} variationIndex={variationIndex}/>;
  if (block.kind === "prepared-application") return <PreparedApplicationBlock block={block} messageId={messageId} onSubmitApplication={onSubmitApplication} onUpdateWorkspace={onUpdateWorkspace}/>;
  if (block.kind === "business-summary") return <BusinessSummaryBlock block={block} onNavigate={onNavigate}/>;
  return (
    <section className="mt-3 rounded-2xl border border-[#E3EAF3] bg-white p-3.5">
      <div className="flex items-center gap-2"><GraduationCap size={16} className="text-[#1264EB]"/><p className="text-[11px] font-extrabold text-[#173A6B]">{block.title}</p></div>
      <p className="mt-1 text-[10px] leading-5 text-[#62748B]">{block.message}</p>
      {block.href && <button type="button" className={secondary + " mt-3"} onClick={() => onNavigate(block.href!)}>{copy.open} <ArrowUpRight size={13}/></button>}
    </section>
  );
}
