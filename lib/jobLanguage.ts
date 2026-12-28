export type JobLanguageCode = "fr" | "en" | "es" | "pt" | "ar" | "sw";

export const JOBLY_LANGUAGES: Record<JobLanguageCode, { name: string; nativeName: string }> = {
  fr: { name: "French", nativeName: "Français" },
  en: { name: "English", nativeName: "English" },
  es: { name: "Spanish", nativeName: "Español" },
  pt: { name: "Portuguese", nativeName: "Português" },
  ar: { name: "Arabic", nativeName: "العربية" },
  sw: { name: "Swahili", nativeName: "Kiswahili" },
};

const ALIASES: Record<string, JobLanguageCode> = {
  fr: "fr", français: "fr", francais: "fr", french: "fr",
  en: "en", english: "en", anglais: "en",
  es: "es", español: "es", espanol: "es", spanish: "es", espagnol: "es",
  pt: "pt", português: "pt", portugues: "pt", portuguese: "pt", portugais: "pt",
  ar: "ar", العربية: "ar", arabic: "ar", arabe: "ar",
  sw: "sw", kiswahili: "sw", swahili: "sw",
};

export function normalizeJobLanguage(value: unknown): JobLanguageCode | null {
  const raw = String(value ?? "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return Object.prototype.hasOwnProperty.call(ALIASES,raw) ? ALIASES[raw] : null;
}

export function detectJobLanguage(text: string, hint?: unknown): JobLanguageCode {
  const hinted = normalizeJobLanguage(hint);
  if (hinted) return hinted;
  // Language names, required skills and city names need not be the language of the posting.
  const n = text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const words = new Set<string>(n.match(/\p{L}+/gu) ?? []);
  const markers: Record<JobLanguageCode,string> = {
    fr: "recherche recherchee recrute emploi embauche technicien poste travail entreprise candidature envoyer postuler missions profil requis pour avec exigee les des une vous votre nous dans titulaire recrutement",
    en: "job position engineer technician applicant applications responsibilities duties qualifications requirements apply hiring looking seeking working for with the your role required skills team our join must",
    pt: "vaga vagas emprego trabalho conhecimentos para com uma recrutamento requisitos enviar curriculo nao estamos contratacao empresa",
    es: "vacante vacantes empleo trabajo para con una estamos buscamos requisitos enviar puesto contratacion solicitud empresa ofrecemos",
    sw: "kazi ajira tunatafuta waombaji nafasi kuomba mahitaji uzoefu ujuzi katika kuajiri",
    ar: ""
  };
  const scores = (Object.keys(markers) as JobLanguageCode[]).map(code => ({
    code,
    score: code === "ar" ? [...words].filter(w => /\p{Script=Arabic}/u.test(w)).length :
      markers[code].split(" ").filter(w => words.has(w)).length,
  })).sort((a,b) => b.score - a.score);
  if (scores[0].score > scores[1].score) return scores[0].code;
  if ([...words].some(w => /\p{Script=Arabic}/u.test(w))) return "ar";
  if (/\b(arabe|arabic)\b/.test(n)) return "ar";
  if (/\b(kiswahili|swahili)\b/.test(n)) return "sw";
  if (/\b(portugues|portuguese|portugais|vaga|vagas|recrutamento)\b/.test(n)) return "pt";
  if (/\b(espanol|spanish|espagnol|vacante|empleo)\b/.test(n)) return "es";
  if (/\b(english|job title|responsibilities|requirements|apply now)\b/.test(n)) return "en";
  return "fr";
}

export function detectLanguageRequirements(text: string): JobLanguageCode[] {
  const n = text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const requirement = /(requis|requise|requis[e]?|exige|exigee|obligatoire|required|must|mandatory|fluent|courant|bilingue|professionnel|professional|maitrise|proficiency|nivel|nivel avanzado|obrigatorio|fluente|مطلوب|متقدم)/;
  const patterns: Array<[JobLanguageCode, RegExp]> = [
    ["en", /anglais|english/],
    ["fr", /francais|french/],
    ["es", /espanol|spanish|espagnol/],
    ["pt", /portugues|portuguese|portugais/],
    ["ar", /arabe|arabic|العربية/],
    ["sw", /swahili|kiswahili/],
  ];
  const out = patterns.filter(([, pattern]) => {
    const matches = [...n.matchAll(new RegExp(pattern.source, "g"))];
    return matches.some(m => {
      const start = Math.max(0, (m.index ?? 0) - 55);
      const end = Math.min(n.length, (m.index ?? 0) + m[0].length + 55);
      return requirement.test(n.slice(start, end));
    });
  }).map(([code]) => code);
  const bilingual = /(bilingue|bilingual)/.test(n);
  if (bilingual) {
    for (const code of ["fr", "en"] as JobLanguageCode[]) {
      if (patterns.some(([c, p]) => c === code && p.test(n))) out.push(code);
    }
  }
  return Array.from(new Set(out));
}
