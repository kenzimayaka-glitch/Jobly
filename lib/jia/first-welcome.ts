import type { CoreLanguage } from "../i18n/africaLanguages";
type WelcomeCopy = {kicker:string; title:string; subtitle:string; features:readonly (readonly [string,string])[]; control:string; continue:string; back:string};
export const JIA_FIRST_WELCOME: Record<CoreLanguage, WelcomeCopy> = {
  fr: {kicker:"Votre intelligence de carrière",title:"Bienvenue. Je suis J’IA.",subtitle:"Votre assistante JOBLY pour avancer avec méthode, du talent au recrutement.",features:[
    ["Opportunités","Explorez les offres et les pistes adaptées à vos objectifs."],
    ["CV et candidatures","Préparez vos documents et vos démarches."],
    ["Évolution professionnelle","Identifiez vos compétences et vos prochaines étapes."],
    ["Recrutement","Aidez vos équipes à organiser et suivre leurs recrutements."]
  ],control:"J’IA vous accompagne. Vous gardez la maîtrise de vos choix et de vos actions.",continue:"Choisir mon espace JOBLY",back:"Retour"},
  en: {kicker:"Your career intelligence",title:"Welcome. I’m J’IA.",subtitle:"Your JOBLY assistant for a structured journey, from talent to recruitment.",features:[
    ["Opportunities","Explore jobs and pathways aligned with your goals."],["CVs and applications","Prepare your documents and next steps."],["Career growth","Identify your skills and plan what comes next."],["Recruitment","Help your teams organize and track recruitment."]
  ],control:"J’IA supports you. You stay in control of your choices and actions.",continue:"Choose my JOBLY space",back:"Back"},
  ar: {kicker:"ذكاء مسيرتك المهنية",title:"مرحبًا. أنا J’IA.",subtitle:"مساعدتك في JOBLY للتقدم بخطوات مدروسة، من البحث عن عمل إلى التوظيف.",features:[
    ["الفرص","استكشف الوظائف والمسارات المناسبة لأهدافك."],["السيرة الذاتية والطلبات","جهّز مستنداتك وخطواتك القادمة."],["التطور المهني","حدد مهاراتك وخطط لخطواتك القادمة."],["التوظيف","ساعد فريقك على تنظيم عمليات التوظيف ومتابعتها."]
  ],control:"تدعمك J’IA، وتظل أنت صاحب القرار والتحكم في أفعالك.",continue:"اختر مساحتي في JOBLY",back:"رجوع"},
  pt: {kicker:"A sua inteligência de carreira",title:"Bem-vindo. Sou a J’IA.",subtitle:"A sua assistente JOBLY para avançar com método, do talento ao recrutamento.",features:[
    ["Oportunidades","Explore vagas e caminhos alinhados com os seus objetivos."],["Currículos e candidaturas","Prepare os seus documentos e próximos passos."],["Evolução profissional","Identifique as suas competências e planeie os próximos passos."],["Recrutamento","Ajude as suas equipas a organizar e acompanhar o recrutamento."]
  ],control:"A J’IA acompanha-o. Mantém o controlo das suas escolhas e ações.",continue:"Escolher o meu espaço JOBLY",back:"Voltar"},
  es: {kicker:"Tu inteligencia profesional",title:"Bienvenido. Soy J’IA.",subtitle:"Tu asistente JOBLY para avanzar con método, del talento a la contratación.",features:[
    ["Oportunidades","Explora ofertas y opciones acordes con tus objetivos."],["Currículum y candidaturas","Prepara tus documentos y próximos pasos."],["Desarrollo profesional","Identifica tus competencias y planifica tus próximos pasos."],["Selección de personal","Ayuda a tu equipo a organizar y seguir sus procesos de selección."]
  ],control:"J’IA te acompaña. Tú mantienes el control de tus decisiones y acciones.",continue:"Elegir mi espacio JOBLY",back:"Volver"},
  sw: {kicker:"Akili kwa taaluma yako",title:"Karibu. Mimi ni J’IA.",subtitle:"Msaidizi wako wa JOBLY kwa hatua za taaluma na uajiri.",features:[
    ["Fursa","Chunguza nafasi za kazi zinazolingana na malengo yako."],["Wasifu na maombi","Andaa nyaraka zako na hatua zinazofuata."],["Ukuaji wa taaluma","Tambua ujuzi wako na panga hatua zinazofuata."],["Uajiri","Saidia timu yako kupanga na kufuatilia uajiri."]
  ],control:"J’IA inakusaidia. Wewe ndiye unayedhibiti maamuzi na matendo yako.",continue:"Chagua nafasi yangu ya JOBLY",back:"Rudi"}
};
