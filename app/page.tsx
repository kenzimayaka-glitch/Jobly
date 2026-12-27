"use client";

import {isProviderEmailOtp,EMAIL_OTP_MIN_LENGTH,EMAIL_OTP_MAX_LENGTH} from "@/lib/recovery-policy";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {useI18n} from "../lib/i18n";
import {AFRICA_LANGUAGES,CORE_LANGUAGES} from "../lib/i18n/africaLanguages";
import {ENTRY_PACKS,ENTRY_UI,ENTRY_HEADLINES,ENTRY_BENEFITS} from "../lib/i18n/entryLanguages";
import Image from "next/image";
import Link from "next/link";
import {useTheme} from "@/components/ThemeProvider";
import { Sun, Moon } from "lucide-react";
import { AnimatePresence, motion, animate } from "framer-motion";
import {
  loginWithUsernamePassword,
  requestEmailOtp,
  verifyEmailOtp,
  signInWithGoogle,
  completeSignupProfile,
  requestPasswordReset,
  validatePassword,
  checkUsernameAvailable,
  suggestJoblyIdentifier,
} from "../lib/auth";
import { setRememberMe, getSupabaseClient } from "../lib/supabase";
import { assertPasswordNotPwned } from "../lib/pwnedPasswords";
import { JOBLY_IDENTITY_V2 } from "../lib/identity-v2";
import { readSignupDraft, readPendingSignupDraft, writeSignupDraft, clearSignupDraft } from "../lib/signup-draft";
import JoblyLogo from "../components/JoblyLogo";
import AuthExperienceShell from "../components/AuthExperienceShell";
import JiaFirstWelcome from "../components/jia/JiaFirstWelcome";
import {
  GoogleIcon,
  PhoneIcon,
  ShieldStarIcon,
  PeopleStarIcon,
  CheckCircleIcon,
} from "../components/AuthIcons";

type Screen = "welcome" | "login" | "signup" | "signup-otp" | "signup-password" | "journey" | "jia-welcome" | "forgot" | "reset-sent";
type Language = "fr" | "en";
type CropState = { scale: number; x: number; y: number };

const COUNTRY_CODES = [
  ["AI","+1"],["AQ","+672"],["BL","+590"],["BV","+47"],["CC","+61"],["CK","+682"],["CX","+61"],["GG","+44"],["GS","+500"],["HM","+672"],["IO","+246"],["MF","+590"],["PN","+64"],["SJ","+47"],["TF","+262"],["YT","+262"],
  ["AF","+93"],["AL","+355"],["DZ","+213"],["AD","+376"],["AO","+244"],["AG","+1"],["AR","+54"],["AM","+374"],["AU","+61"],["AT","+43"],["AZ","+994"],["BS","+1"],["BH","+973"],["BD","+880"],["BB","+1"],["BY","+375"],["BE","+32"],["BZ","+501"],["BJ","+229"],["BT","+975"],["BO","+591"],["BA","+387"],["BW","+267"],["BR","+55"],["BN","+673"],["BG","+359"],["BF","+226"],["BI","+257"],["CV","+238"],["KH","+855"],["CM","+237"],["CA","+1"],["CF","+236"],["TD","+235"],["CL","+56"],["CN","+86"],["CO","+57"],["KM","+269"],["CG","+242"],["CD","+243"],["CR","+506"],["CI","+225"],["HR","+385"],["CU","+53"],["CY","+357"],["CZ","+420"],["DK","+45"],["DJ","+253"],["DM","+1"],["DO","+1"],["EC","+593"],["EG","+20"],["SV","+503"],["GQ","+240"],["ER","+291"],["EE","+372"],["SZ","+268"],["ET","+251"],["FJ","+679"],["FI","+358"],["FR","+33"],["GA","+241"],["GM","+220"],["GE","+995"],["DE","+49"],["GH","+233"],["GR","+30"],["GD","+1"],["GT","+502"],["GN","+224"],["GW","+245"],["GY","+592"],["HT","+509"],["HN","+504"],["HU","+36"],["IS","+354"],["IN","+91"],["ID","+62"],["IR","+98"],["IQ","+964"],["IE","+353"],["IL","+972"],["IT","+39"],["JM","+1"],["JP","+81"],["JO","+962"],["KZ","+7"],["KE","+254"],["KI","+686"],["KP","+850"],["KR","+82"],["KW","+965"],["KG","+996"],["LA","+856"],["LV","+371"],["LB","+961"],["LS","+266"],["LR","+231"],["LY","+218"],["LI","+423"],["LT","+370"],["LU","+352"],["MG","+261"],["MW","+265"],["MY","+60"],["MV","+960"],["ML","+223"],["MT","+356"],["MH","+692"],["MR","+222"],["MU","+230"],["MX","+52"],["FM","+691"],["MD","+373"],["MC","+377"],["MN","+976"],["ME","+382"],["MA","+212"],["MZ","+258"],["MM","+95"],["NA","+264"],["NR","+674"],["NP","+977"],["NL","+31"],["NZ","+64"],["NI","+505"],["NE","+227"],["NG","+234"],["MK","+389"],["NO","+47"],["OM","+968"],["PK","+92"],["PW","+680"],["PS","+970"],["PA","+507"],["PG","+675"],["PY","+595"],["PE","+51"],["PH","+63"],["PL","+48"],["PT","+351"],["QA","+974"],["RO","+40"],["RU","+7"],["RW","+250"],["KN","+1"],["LC","+1"],["VC","+1"],["WS","+685"],["SM","+378"],["ST","+239"],["SA","+966"],["SN","+221"],["RS","+381"],["SC","+248"],["SL","+232"],["SG","+65"],["SK","+421"],["SI","+386"],["SB","+677"],["SO","+252"],["ZA","+27"],["SS","+211"],["ES","+34"],["LK","+94"],["SD","+249"],["SR","+597"],["SE","+46"],["CH","+41"],["SY","+963"],["TW","+886"],["TJ","+992"],["TZ","+255"],["TH","+66"],["TL","+670"],["TG","+228"],["TO","+676"],["TT","+1"],["TN","+216"],["TR","+90"],["TM","+993"],["TV","+688"],["UG","+256"],["UA","+380"],["AE","+971"],["GB","+44"],["US","+1"],["UY","+598"],["UZ","+998"],["VU","+678"],["VA","+39"],["VE","+58"],["VN","+84"],["YE","+967"],["ZM","+260"],["ZW","+263"],["AX","+358"],["AS","+1"],["AW","+297"],["BM","+1"],["BQ","+599"],["VG","+1"],["KY","+1"],["CW","+599"],["FK","+500"],["FO","+298"],["GF","+594"],["PF","+689"],["GI","+350"],["GL","+299"],["GP","+590"],["GU","+1"],["HK","+852"],["IM","+44"],["JE","+44"],["MO","+853"],["MQ","+596"],["MS","+1"],["NC","+687"],["NU","+683"],["NF","+672"],["MP","+1"],["PR","+1"],["RE","+262"],["SH","+290"],["SX","+1"],["PM","+508"],["TC","+1"],["TK","+690"],["VI","+1"],["UM","+1"],["WF","+681"],["EH","+212"]
] as const;

type Country = { code: string; dialCode: string; name: string; flag: string };

function countryFlag(code: string) {
  return code.toUpperCase().replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)));
}

function getCountryName(code: string) {
  try {
    return new Intl.DisplayNames(["fr"], { type: "region" }).of(code) || code;
  } catch {
    return code;
  }
}

const COUNTRIES: Country[] = COUNTRY_CODES.map(([code, dialCode]) => ({
  code, dialCode, name: getCountryName(code), flag: countryFlag(code),
})).sort((a, b) => a.name.localeCompare(b.name, "fr"));

function formatPhoneDisplay(digits: string, countryCode: string) {
  if (countryCode !== "CM") return digits;
  const clean = digits.slice(0, 9);
  const groups = [clean.slice(0, 1), clean.slice(1, 3), clean.slice(3, 5), clean.slice(5, 7), clean.slice(7, 9)].filter(Boolean);
  return groups.join(" ");
}

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M2.5 12s3.3-6 9.5-6 9.5 6 9.5 6-3.3 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/></svg>
  ) : (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 5.9A9.7 9.7 0 0 1 12 5.8c6.2 0 9.5 6.2 9.5 6.2a16.2 16.2 0 0 1-3.1 3.8M6.3 6.8C3.9 8.5 2.5 12 2.5 12s3.3 6.2 9.5 6.2c1.1 0 2.1-.2 3-.5"/><path d="M9.7 9.7a3.2 3.2 0 0 0 4.6 4.6"/></svg>
  );
}

function CameraIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" className="h-7 w-7"><path d="M8.2 5.5 9.4 3.8h5.2l1.2 1.7H19a2 2 0 0 1 2 2v9.1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7.5a2 2 0 0 1 2-2h3.2Z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/><circle cx="12" cy="12" r="3.6" fill="none" stroke="currentColor" strokeWidth="1.7"/></svg>;
}

function CountryPicker({ country, onChange, placeholder }: { country: Country; onChange: (country: Country) => void; placeholder: string }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter((item) => `${item.name} ${item.dialCode} ${item.code}`.toLowerCase().includes(q));
  }, [query]);

  return (
    <div className="relative shrink-0">
      <button type="button" aria-label="Choisir le pays" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex h-10 items-center gap-1.5 rounded-xl px-1.5 text-navy hover:bg-slate-50">
        <span className="text-[20px] leading-none">{country.flag}</span>
        <span className="text-[14px] font-extrabold">{country.dialCode}</span>
        <span className="text-[11px] text-slate-400">⌄</span>
      </button>
      {open && (
        <div className="absolute left-0 top-[46px] z-50 w-[300px] max-w-[calc(100vw-78px)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_18px_45px_rgba(10,42,94,0.18)]">
          <div className="border-b border-slate-100 p-2">
            <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder={placeholder} className="h-9 w-full rounded-xl bg-slate-50 px-3 text-[13px] outline-none" />
          </div>
          <div className="max-h-[260px] overflow-y-auto overscroll-contain p-1">
            {filtered.map((item) => (
              <button key={`${item.code}-${item.dialCode}`} type="button" onClick={() => { onChange(item); setOpen(false); setQuery(""); }} className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left hover:bg-slate-50">
                <span className="w-7 text-[19px]">{item.flag}</span><span className="min-w-0 flex-1 truncate text-[12px] font-semibold text-navy">{item.name}</span><span className="text-[12px] font-bold text-slate-500">{item.dialCode}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}



const translations = {
  fr: {
    title: "Votre avenir\ncommence ici",
    google: "Continuer avec Google",
    conditions: "En continuant, vous acceptez nos Conditions et Politique de confidentialité",
    create: "Créer mon compte",
    login: "Se connecter",
    loginTitle: "Connexion",
    loginSubtitle: "Entrez votre Username et votre Mot de passe",
    username: "Identifiant",
    password: "Mot de passe",
    forgot: "Mot de passe oublié ?",
    noAccount: "Pas encore de compte ?",
    signupTitle: "Créer votre compte",
    signupSubtitle: "Veuillez renseigner vos informations d’identification.",
    lastName: "Nom",
    firstName: "Prénom",
    phone: "Numéro de téléphone",
    email: "Adresse e-mail",
    continue: "Continuer",
    verifyTitle: "Vérifie ton e-mail",
    verifyText: "Un code a été envoyé à",
    verify: "Vérifier le code",
    resend: "Renvoyer le code",
    finalTitle: "Crée ton accès JOBLY",
    finalSubtitle: "Choisi ton Username et ton Mot de passe pour commencer",
    exampleUsername: "Exemple : BITSEKI MAYAKA →",
    uniqueUsername: "Le username doit être unique.",
    usernameFormatHint: "Choisi un Username unique",
    usernameTaken: "Username indisponible",
    usernameChecking: "Vérification…",
    accept: "J'accepte les Conditions d'utilisation et la Politique de confidentialité.",
    signup: "Commencer",
    forgotTitle: "Mot de passe oublié ?",
    forgotText: "Entre l'adresse e-mail associée à ton compte. JOBLY t'enverra un lien sécurisé pour créer un nouveau mot de passe.",
    reset: "Réinitialiser par e-mail",
    sentTitle: "Demande enregistrée",
    sentText: "Si un compte correspond à cette adresse, un lien de récupération sera envoyé. Vérifie ta boîte e-mail.",
    backLogin: "Retour à la connexion",
    back: "← Retour",
    or: "ou",
    terms: "Conditions d'utilisation",
    privacy: "Politique de confidentialité",
    phoneNote: "Ton téléphone est enregistré dans ton profil, mais il n'est pas utilisé pour la connexion.",
    countrySearch: "Rechercher un pays",
    codePlaceholder: "Code reçu par e-mail",
    madeWith: "Conçu avec",
    by: "par MAYAKA",
  },
  en: {
    title: "Your future\nstarts here",
    google: "Continue with Google",
    conditions: "By continuing, you agree to our Terms and Privacy Policy",
    create: "Create my account",
    login: "Sign in",
    loginTitle: "Sign in",
    loginSubtitle: "Username + password",
    username: "Identifier",
    password: "Password",
    forgot: "Forgot password?",
    noAccount: "Don't have an account?",
    signupTitle: "Create your account",
    signupSubtitle: "Please fill in your identification information.",
    lastName: "Last name",
    firstName: "First name",
    phone: "Phone number",
    email: "Email address",
    continue: "Continue",
    verifyTitle: "Verify your email",
    verifyText: "A code was sent to",
    verify: "Verify code",
    resend: "Resend code",
    finalTitle: "Create Your Jobly Identity",
    finalSubtitle: "Choose a strong username and password to secure your JOBLY account.",
    exampleUsername: "Example: BITSEKI MAYAKA →",
    uniqueUsername: "The username must be unique.",
    usernameFormatHint: "Choose a unique Username",
    usernameTaken: "Username unavailable",
    usernameChecking: "Checking…",
    accept: "I accept the Terms of Use and Privacy Policy.",
    signup: "Get started",
    forgotTitle: "Forgot password?",
    forgotText: "Enter the email address associated with your account. JOBLY will send you a secure link to create a new password.",
    reset: "Reset by email",
    sentTitle: "Request received",
    sentText: "If an account matches this address, a recovery link will be sent. Check your inbox.",
    backLogin: "Back to sign in",
    back: "← Back",
    or: "or",
    terms: "Terms of Use",
    privacy: "Privacy Policy",
    phoneNote: "Your phone is saved in your profile, but it is not used to sign in.",
    countrySearch: "Search a country",
    codePlaceholder: "Email code",
    madeWith: "Made with",
    by: "by MAYAKA",
  },
  ...ENTRY_PACKS,
} as const;

const HOME_HEADLINES = [
  { kind: "brand", fr: "L’Afrique regorge de talents et d’opportunités.", en: "Africa is rich in talent and opportunities." },
  { kind: "usage", fr: "Complétez votre profil pour valoriser vos compétences.", en: "Complete your profile to showcase your skills." },
  { kind: "brand", fr: "Votre talent mérite de nouvelles perspectives.", en: "Your talent deserves new opportunities." },
  { kind: "security", fr: "Vérifiez l’identité du recruteur avant tout engagement.", en: "Verify the recruiter's identity before making any commitment." },
  { kind: "brand", fr: "Découvrez des opportunités au-delà de vos frontières.", en: "Discover opportunities beyond your borders." },
  { kind: "usage", fr: "Actualisez régulièrement votre CV.", en: "Update your CV regularly." },
  { kind: "brand", fr: "Rapprochons les talents et les entreprises.", en: "Bring talent and employers closer together." },
  { kind: "usage", fr: "Personnalisez vos candidatures selon les offres.", en: "Tailor your applications to each vacancy." },
  { kind: "brand", fr: "Les compétences d’aujourd’hui construisent l’Afrique de demain.", en: "Today's skills build tomorrow's Africa." },
  { kind: "security", fr: "Ne versez jamais d’argent pour obtenir un emploi.", en: "Never pay money to obtain a job." },
  { kind: "brand", fr: "Accédez gratuitement aux opportunités professionnelles.", en: "Access career opportunities for free." },
  { kind: "usage", fr: "Consultez régulièrement le suivi de vos candidatures.", en: "Check your application status regularly." },
  { kind: "brand", fr: "Trouvez les compétences qui feront grandir votre entreprise.", en: "Find the skills that will help your business grow." },
  { kind: "usage", fr: "Activez vos notifications pour ne manquer aucune opportunité.", en: "Enable notifications so you never miss an opportunity." },
  { kind: "brand", fr: "Avec J’IA, donnez une nouvelle dimension à votre carrière.", en: "With J’IA, take your career to a new level." },
  { kind: "security", fr: "Ne communiquez jamais vos identifiants de connexion.", en: "Never share your login credentials." },
  { kind: "brand", fr: "Un seul espace pour construire votre parcours professionnel.", en: "One place to build your professional journey." },
  { kind: "usage", fr: "Renseignez vos disponibilités et vos préférences professionnelles.", en: "Enter your availability and career preferences." },
  { kind: "brand", fr: "Développez votre réseau, élargissez vos horizons.", en: "Grow your network and broaden your horizons." },
  { kind: "security", fr: "Ne transmettez jamais vos codes de vérification à un tiers.", en: "Never share verification codes with anyone." },
  { kind: "brand", fr: "Transformez vos ambitions en opportunités.", en: "Turn your ambitions into opportunities." },
  { kind: "usage", fr: "Préparez vos entretiens en consultant les informations du recruteur.", en: "Prepare for interviews by reviewing the employer's information." },
  { kind: "brand", fr: "Construisons ensemble l’avenir professionnel de l’Afrique.", en: "Together, let’s build Africa’s professional future." },
  { kind: "usage", fr: "Vérifiez vos coordonnées avant d’envoyer une candidature.", en: "Check your contact details before submitting an application." },
  { kind: "security", fr: "Signalez toute offre suspecte ou demande inhabituelle.", en: "Report suspicious job listings or unusual requests." },
] as const;
const HOME_HEADLINE_PERIOD_MS = 6000;

const BENEFITS = {
  fr: [
    { Icon: ShieldStarIcon, kind: "static", title: "RECHERCHE D’EMPLOI", subtitle: "Accédez aux opportunités qui correspondent le mieux à votre profil.", iconClass: "text-[#3478C8]" },
    { Icon: PeopleStarIcon, kind: "offers", title: "DES OFFRES DE TOUTE L’AFRIQUE", subtitle: "Offres disponibles sur Jobly à travers l’Afrique.", iconClass: "text-[#8064D8]" },
    { Icon: CheckCircleIcon, kind: "talents", title: "TALENTS", subtitle: "Talents partout en Afrique.", iconClass: "text-[#28A99B]" },
    { Icon: ShieldStarIcon, kind: "static", title: "J’IA", subtitle: "Préparez chaque candidature avec J’IA et gardez la main sur l’envoi.", iconClass: "text-[#D99A16]" },
  ],
  en: [
    { Icon: ShieldStarIcon, kind: "static", title: "JOB SEARCH", subtitle: "Access opportunities that best match your profile.", iconClass: "text-[#3478C8]" },
    { Icon: PeopleStarIcon, kind: "offers", title: "OFFERS ACROSS AFRICA", subtitle: "Offers available on Jobly across Africa.", iconClass: "text-[#8064D8]" },
    { Icon: CheckCircleIcon, kind: "talents", title: "TALENT", subtitle: "Talents across Africa.", iconClass: "text-[#28A99B]" },
    { Icon: ShieldStarIcon, kind: "static", title: "J’IA", subtitle: "Prepare each application with J’IA and decide when to send it.", iconClass: "text-[#D99A16]" },
  ],
} as const;


type PublicHomeStats = { offersCount: number; talentsCount: number };

function AnimatedCounter({ value, locale }: { value: number | null; locale: string }) {
  const [displayedValue, setDisplayedValue] = useState<number | null>(null);
  const previousValue = useRef(0);

  useEffect(() => {
    if (value === null) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { previousValue.current=value; setDisplayedValue(value); return; }
    const controls = animate(previousValue.current, value, {
      duration: 0.9,
      ease: "easeOut",
      onUpdate: (latest) => {
        previousValue.current = latest;
        setDisplayedValue(Math.round(latest));
      },
      onComplete: () => {
        previousValue.current = value;
        setDisplayedValue(value);
      },
    });
    return () => controls.stop();
  }, [value]);

  if (value === null) return <span aria-label="Chargement">…</span>;
  return <span>{new Intl.NumberFormat(locale).format(displayedValue ?? 0)}</span>;
}

function PasswordRules({ password }: { password: string }) {
  const rules = [
    ["6 caractères minimum", password.length >= 6],
    ["Une minuscule", /[a-z]/.test(password)],
    ["Une majuscule", /[A-Z]/.test(password)],
    ["Un chiffre", /\d/.test(password)],
    ["Un caractère spécial", /[^A-Za-z0-9]/.test(password)],
  ] as const;
  return <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-500">{rules.map(([label, ok]) => <span key={label} className={ok ? "font-bold text-emerald-600" : ""}>{ok ? "✓" : "○"} {label}</span>)}</div>;
}

// Jauge de force du mot de passe — palette "Canari" demandée par le CEO
// (14/09/2026). Le score (0-100) détermine à la fois la couleur de la barre
// et si le mot de passe est accepté : en dessous de 50 (Faible/Moyen), le
// bouton "Commencer" reste désactivé.
function computePasswordScore(password: string) {
  if (!password) return 0;
  let score = 0;
  score += (Math.min(password.length, 16) / 16) * 30;
  if (/[a-z]/.test(password)) score += 15;
  if (/[A-Z]/.test(password)) score += 20;
  if (/\d/.test(password)) score += 20;
  if (/[^A-Za-z0-9]/.test(password)) score += 25;
  return Math.min(100, Math.round(score));
}

const PASSWORD_TIERS = [
  { max: 25, label: "Faible", color: "#FF2D2D", accepted: false, hint: "Ajoute des minuscules, majuscules, chiffres et un symbole." },
  { max: 50, label: "Moyen", color: "#FF7900", accepted: false, hint: "Ajoute une majuscule et un symbole pour passer en bleu." },
  { max: 75, label: "Bon", color: "#FFDE00", accepted: true, hint: "Ajoute une majuscule et un symbole pour passer en bleu." },
  { max: 90, label: "Fort", color: "#214BFF", accepted: true, hint: "Encore un petit effort pour un mot de passe excellent." },
  { max: 101, label: "Excellent", color: "gradient", accepted: true, hint: "Mot de passe excellent ✨" },
] as const;

function passwordTier(score: number) {
  return PASSWORD_TIERS.find((tier) => score < tier.max) ?? PASSWORD_TIERS[PASSWORD_TIERS.length - 1];
}

function PasswordStrengthGauge({ password }: { password: string }) {
  const score = computePasswordScore(password);
  const tier = passwordTier(score);
  const isExcellent = tier.label === "Excellent";
  const barStyle = isExcellent
    ? { width: `${score}%`, background: "linear-gradient(90deg, #10B981, #8B5CF6)" }
    : { width: `${Math.max(score, password ? 6 : 0)}%`, background: tier.color };
  return (
    <div className="mb-1">
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
        <motion.div
          className="h-full rounded-full"
          style={barStyle}
          initial={false}
          animate={{ width: barStyle.width }}
          transition={{ duration: 0.25, ease: "easeOut" }}
        />
      </div>
      <div className="mt-1.5 flex items-center justify-between text-[11px]">
        <span className="font-bold" style={{ color: isExcellent ? "#8B5CF6" : tier.color }}>
          {password ? tier.label : ""}
          {isExcellent && <motion.span className="ml-1 inline-block" animate={{ rotate: [0, 15, -15, 0], scale: [1, 1.2, 1] }} transition={{ duration: 1.1, repeat: Infinity }} aria-hidden="true">✨</motion.span>}
        </span>
        {password && <span className="text-slate-400">{tier.hint}</span>}
      </div>
    </div>
  );
}

// Rognage de photo de profil — même logique que app/onboarding/page.tsx
// (déplacement + zoom sur canvas 900x900) pour un comportement identique
// entre les deux parcours d'inscription.
function Cropper({ src, onCancel, onConfirm }: { src: string; onCancel: () => void; onConfirm: (file: File) => void }) {
  const imageRef = useRef<HTMLImageElement>(null);
  const [crop, setCrop] = useState<CropState>({ scale: 1, x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef({ x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function pointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { x: e.clientX - crop.x, y: e.clientY - crop.y };
    setDragging(true);
  }
  function pointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    setCrop((c) => ({ ...c, x: e.clientX - dragRef.current.x, y: e.clientY - dragRef.current.y }));
  }
  function pointerUp() { setDragging(false); }

  async function confirm() {
    const image = imageRef.current;
    if (!image) return;
    setBusy(true); setError("");
    try {
      // Filet de sécurité (15/09/2026) : sur certains mobiles, un clic rapide
      // sur "Sélectionner" pouvait survenir avant la fin du chargement de
      // l'<img> (naturalWidth/naturalHeight encore à 0), ce qui produisait un
      // canvas vide et un blob silencieusement ignoré — "le clic ne prenait
      // pas". On attend explicitement la fin du chargement avant de rogner.
      if (!image.complete || image.naturalWidth === 0) {
        await new Promise<void>((resolve, reject) => {
          const onLoad = () => { cleanup(); resolve(); };
          const onError = () => { cleanup(); reject(new Error("load-failed")); };
          const cleanup = () => { image.removeEventListener("load", onLoad); image.removeEventListener("error", onError); };
          image.addEventListener("load", onLoad, { once: true });
          image.addEventListener("error", onError, { once: true });
        });
      }
      const canvas = document.createElement("canvas");
      canvas.width = 900; canvas.height = 900;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("canvas-unavailable");
      const naturalW = image.naturalWidth;
      const naturalH = image.naturalHeight;
      const base = Math.max(naturalW, naturalH);
      if (!base) throw new Error("empty-image");
      const visibleSize = 220;
      const renderedW = (naturalW / base) * visibleSize * crop.scale;
      const renderedH = (naturalH / base) * visibleSize * crop.scale;
      const sourceScale = 900 / visibleSize;
      const dx = (visibleSize - renderedW) / 2 + crop.x;
      const dy = (visibleSize - renderedH) / 2 + crop.y;
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, 900, 900);
      ctx.drawImage(image, dx * sourceScale, dy * sourceScale, renderedW * sourceScale, renderedH * sourceScale);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
      if (!blob) throw new Error("blob-failed");
      onConfirm(Object.assign(blob, { name: "jobly-profile.jpg", lastModified: Date.now() }) as File);
    } catch {
      setError("La photo n'a pas pu être traitée. Réessaie avec une autre image.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 px-5 backdrop-blur-sm">
    <div className="w-full max-w-[360px] rounded-2xl bg-white p-5 shadow-2xl">
      <div className="mb-4 flex items-center justify-between"><div><h2 className="text-lg font-extrabold text-navy">Rogner la photo</h2><p className="text-xs text-slate-400">Déplace la photo puis ajuste le zoom.</p></div><button type="button" onClick={onCancel} className="rounded-full px-3 py-1 text-sm font-bold text-slate-500">Fermer</button></div>
      <div className="mx-auto h-[220px] w-[220px] overflow-hidden rounded-full bg-slate-100 ring-4 ring-[#FFDE00]/35" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp} style={{ touchAction: "none", cursor: dragging ? "grabbing" : "grab" }}>
        <img ref={imageRef} src={src} alt="Aperçu à rogner" draggable={false} className="pointer-events-none h-full w-full select-none object-contain" style={{ transform: `translate(${crop.x}px, ${crop.y}px) scale(${crop.scale})` }} />
      </div>
      <input aria-label="Zoom de la photo" type="range" min="1" max="2.2" step="0.01" value={crop.scale} onChange={(e) => setCrop((c) => ({ ...c, scale: Number(e.target.value) }))} className="mt-5 w-full accent-[#FFDE00]" />
      {error && <p className="mt-3 text-center text-xs font-bold text-red-600" role="alert">{error}</p>}
      <div className="mt-4 grid grid-cols-2 gap-3"><button type="button" onClick={onCancel} className="h-12 rounded-2xl border border-slate-200 font-bold text-navy">Annuler</button><button type="button" onClick={confirm} disabled={busy} className="h-12 rounded-2xl bg-[#FFDE00] font-extrabold text-black shadow-lg disabled:opacity-60">{busy ? "…" : "Sélectionner"}</button></div>
    </div>
  </div>;
}

// 5 pages "journey" après la création de l'identité — inspiré Duolingo/TikTok :
// on montre la valeur de l'app avant de demander quoi que ce soit d'autre.
const JOURNEY_SLIDES = [
  { emoji: "💼", tint: "#EAF2FF", accent: "#0057B8", title: "Découvrez les opportunités", subtitle: "Explorez les offres disponibles selon vos objectifs." },
  { emoji: "🧠", tint: "#F0E9FF", accent: "#8B5CF6", title: "Améliorez votre CV avec J’IA", subtitle: "Préparez et révisez votre profil professionnel." },
  { emoji: "📄", tint: "#E8F5E9", accent: "#10B981", title: "Préparez un CV lisible", subtitle: "Structurez vos compétences et vos expériences." },
  { emoji: "🎯", tint: "#FFF3E8", accent: "#FFE135", title: "Ciblez vos candidatures", subtitle: "Comparez votre profil aux critères des offres." },
  { emoji: "🌍", tint: "#EAF2FF", accent: "#0A1931", title: "Entreprise, Candidat, Freelance… Choisis ton monde", subtitle: "J'IA s'adapte à qui tu es aujourd'hui." },
] as const;

export default function Home() {
  const [screen, setScreen] = useState<Screen>("welcome");
  const previousScreen = useRef<Screen | null>(null);
  useLayoutEffect(() => {
    if (previousScreen.current===screen) return;
    const initial=previousScreen.current===null;
    previousScreen.current=screen;
    if (initial && !window.history.state?.jobly && (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type!=="back_forward") return;
    const heading=document.querySelector<HTMLElement>(".jobly-auth-step h1, .jobly-entry h1");
    if (!heading) return;
    heading.tabIndex=-1;
    heading.focus({preventScroll:true});
    heading.scrollIntoView({block:"nearest",behavior:"instant"});
  },[screen]);
  const [headlineIndex, setHeadlineIndex] = useState(0);
  const [homeStats, setHomeStats] = useState<PublicHomeStats | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [suggested, setSuggested] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [cropSource, setCropSource] = useState("");
  const [busy, setBusy] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);
  const [message, setMessage] = useState("");
  const {displayLanguage,setDisplayLanguage}=useI18n();
  const ui=ENTRY_UI[displayLanguage];
  const [lang, setLang] = useState<"fr" | "en">("fr");
  const [country, setCountry] = useState<Country>(() => COUNTRIES.find((item) => item.code === "CM") || COUNTRIES[0]);
  const [usernameStatus, setUsernameStatus] = useState<"idle" | "checking" | "available" | "taken" | "invalid">("idle");
  const [journeyIndex, setJourneyIndex] = useState(0);
  const journeyPointerRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const {resolvedTheme,setThemeMode}=useTheme();
  const darkMode=resolvedTheme==="dark";
  const [rememberMe, setRememberMeState] = useState(false);
  const [nativeLoginAvailable, setNativeLoginAvailable] = useState(false);
  const nativeLoginNonce = useRef<string | null>(null);
  const loginInFlight = useRef(false);
  const [nativeOtpAvailable, setNativeOtpAvailable] = useState(false);
  const [nativeDetailsAvailable, setNativeDetailsAvailable] = useState(false);
  const nativeDetailsNonce = useRef<string | null>(null);
  const signupRequestInFlight = useRef(false);
  const signupFinishInFlight = useRef(false);
  const nativeDetailsEmail = useRef("");
  const nativeDetailsInput = useRef<SignupDetails | null>(null);
  const nativeDetailsVerified = useRef(false);
  const nativeOtpNonce = useRef<string | null>(null);
  const otpInFlight = useRef(false);
  const nativeOtpVerified = useRef(false);

  useEffect(() => {
    let active = true;
    let controller: AbortController | null = null;

    const refreshStats = async () => {
      controller?.abort();
      controller = new AbortController();

      try {
        const response = await fetch("/api/public/home-stats", {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("home-stats-unavailable");

        const payload = await response.json() as Partial<PublicHomeStats>;
        if (
          !Number.isSafeInteger(payload.offersCount) ||
          !Number.isSafeInteger(payload.talentsCount) ||
          (payload.offersCount ?? -1) < 0 ||
          (payload.talentsCount ?? -1) < 0
        ) throw new Error("invalid-home-stats");

        if (active) {
          setHomeStats({
            offersCount: payload.offersCount as number,
            talentsCount: payload.talentsCount as number,
          });
        }
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
        // Keep the last verified values; never replace unavailable data with marketing numbers.
      }
    };

    void refreshStats();
    const interval = window.setInterval(() => void refreshStats(), 60_000);

    return () => {
      active = false;
      controller?.abort();
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (screen !== "welcome" && screen !== "login") return;
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const interval = window.setInterval(() => {
      if (!document.hidden && !motionPreference.matches) setHeadlineIndex((current) => (current + 1) % (HOME_HEADLINES.length * 3));
    }, HOME_HEADLINE_PERIOD_MS);
    return () => window.clearInterval(interval);
  }, [screen]);

  // Piège "retour" DÉFINITIF (15/09/2026) : la version du 14/09 encodait bien
  // l'écran dans history.state, mais elle ne posait qu'UNE seule entrée de
  // "socle" (replaceState sur l'entrée de chargement de page elle-même).
  // Sur certains WebView Android en mode PWA installée (display:standalone),
  // cette entrée de socle peut être confondue avec l'entrée "hors app" par le
  // système, et la touche retour matérielle ferme alors l'app dès le premier
  // appui sur un écran comme "login". On rend le piège hermétique : (1) on
  // EMPILE (pushState, jamais replaceState) une entrée de garde dédiée
  // au-dessus de l'entrée de chargement, donc il y a toujours au moins un
  // niveau "à nous" ; (2) si jamais le popstate remonte quand même jusqu'à
  // une entrée qui ne nous appartient pas (state.jobly absent/faux — donc
  // qu'on est retombé sur l'entrée d'avant l'app), on ré-empile
  // IMMÉDIATEMENT une nouvelle entrée de garde et on réaffiche "welcome" au
  // lieu de laisser le navigateur/l'app se fermer. Résultat : peu importe le
  // nombre d'appuis sur retour, l'app ne se ferme jamais toute seule ; elle
  // retombe toujours sur l'écran d'accueil en dernier recours.
  useEffect(() => {
    try {
      if (!(window.history.state && window.history.state.jobly)) {
        window.history.pushState({ ...window.history.state, jobly: true, screen: "welcome", joblyGuard: true }, "", window.location.href);
      }
    } catch {}
  }, []);

  // Restauration après actualisation (15/09/2026) : un F5/rechargement de
  // page réinitialise systématiquement le state React à "welcome", alors que
  // window.history.state garde en mémoire l'écran réel où l'utilisateur se
  // trouvait (voir goTo ci-dessous). On restaure les écrans qui ne dépendent
  // que de champs déjà persistés (nom/prénom/téléphone dans le brouillon
  // localStorage) directement ; pour l'écran "Crée tes accès Jobly", qui
  // suppose un e-mail déjà vérifié par OTP, on vérifie qu'une session
  // Supabase active existe avant de restaurer — sinon on retombe sur la
  // connexion plutôt que de laisser l'écran s'afficher à moitié vide.
  useEffect(() => {
    try {
      const state = window.history.state as { jobly?: boolean; screen?: Screen } | null;
      const restored = state?.jobly ? state.screen : undefined;
      if (!restored || restored === "welcome") return;
      const restoreDraft = (verifiedEmail?: string) => {
        try {
          const d = verifiedEmail ? readSignupDraft(verifiedEmail) : readPendingSignupDraft();
          if (!d) return false;
          if (!verifiedEmail) setEmail(d.email);
          if (d.firstName) setFirstName(d.firstName);
          if (d.lastName) setLastName(d.lastName);
          const restoredCountry=COUNTRIES.find(c=>c.code===d.country);
          if(restoredCountry)setCountry(restoredCountry);
          if(typeof d.phone==="string")setPhone(restoredCountry&&d.phone.startsWith(restoredCountry.dialCode)?d.phone.slice(restoredCountry.dialCode.length):d.phone.replace(/\D/g,""));
          return Boolean(restoredCountry && d.firstName.trim() && d.lastName.trim() && d.phone.trim());
        } catch { return false; }
      };
      const SAFE_SCREENS: Screen[] = ["login", "signup", "forgot", "reset-sent"];
      if (SAFE_SCREENS.includes(restored)) {
        if (restored === "signup") restoreDraft();
        setScreen(restored);
        return;
      }
      if (restored === "signup-otp" || restored === "signup-password") {
        (async () => {
          const { data } = await getSupabaseClient().auth.getSession();
          if (data.session?.user?.email) {
            setEmail(data.session.user.email);
            if (restoreDraft(data.session.user.email)) setScreen("signup-password");
            else window.location.replace("/onboarding");
          } else {
            setScreen("login");
          }
        })();
      }
    } catch {}
  }, []);

  function goTo(next: Screen) {
    try { window.history.pushState({ ...window.history.state, joblyGuard: false, jobly: true, screen: next }, "", window.location.href); } catch {}
    setScreen(next);
  }

  // Navigation "arrière" (bouton retour intégré) : on délègue à history.back() pour
  // que ce soit le MÊME code (le listener popstate ci-dessous) qui restaure l'écran
  // précédent, que le déclencheur soit ce bouton ou la touche retour native.
  function goBack() {
    try { window.history.back(); } catch { setScreen("welcome"); }
  }

  // Touche retour du téléphone / navigateur : restaure l'écran encodé dans
  // l'entrée d'historique visée. Si l'entrée visée n'appartient pas à l'app
  // (on est remonté au-delà de notre garde), on ré-arme immédiatement une
  // nouvelle garde par-dessus et on retombe sur "welcome" — l'app ne se
  // décharge jamais.
  useEffect(() => {
    function onPopState(event: PopStateEvent) {
      const state = event.state as { jobly?: boolean; screen?: Screen } | null;
      if (!state || !state.jobly) {
        try { window.history.pushState({ ...window.history.state, jobly: true, screen: "welcome", joblyGuard: true }, "", window.location.href); } catch {}
        setScreen("welcome");
        return;
      }
      setScreen(state.screen || "welcome");
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  function toggleDarkMode() {
    setThemeMode(darkMode ? "light" : "dark");
  }

  // Arrivée depuis /onboarding après création de l'identité : on saute
  // directement sur le parcours "Journey" + animation J'IA avec le username
  // fraîchement choisi, sans repasser par l'écran d'accueil.
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("screen") === "login") { setScreen("login"); return; }
      if (params.get("screen") === "journey") {
        const u = params.get("u");
        if (u) setUsername(u);
        setJourneyIndex(0);
        setScreen("journey");
        window.history.replaceState({ jobly: true, screen: "journey" }, "", "/");
      }
    } catch {}
  }, []);

  // 15/09/2026 : un numéro tapé avec le 0 initial ("0681972237", habitude
  // fréquente) était rejeté car le 0 n'appartient pas au numéro E.164 — on le
  // retire avant validation, comme le font la plupart des apps de téléphonie.
  const rawPhoneDigits = phone.replace(/\D/g, "");
  const phoneDigits = rawPhoneDigits.length > 1 && rawPhoneDigits.startsWith("0") ? rawPhoneDigits.slice(1) : rawPhoneDigits;
  const phoneE164 = `${country.dialCode}${phoneDigits}`;
  const validPhone = country.code === "CM" ? /^6\d{8}$/.test(phoneDigits) : phoneDigits.length >= 6 && phoneDigits.length <= 15;
  // Le username est soumis à la même règle partout : non vide, 40 caractères max.
  // L'unicité est ensuite vérifiée côté API avant la création du compte.
  const validUsername = username.trim().length > 0 && username.trim().length <= 40;
  const passwordError = validatePassword(password);
  useEffect(() => {
    if(!JOBLY_IDENTITY_V2 || screen!=="signup-password" || suggested || !lastName.trim()) return;
    let cancelled=false;
    void suggestJoblyIdentifier(lastName).then(value=>{if(!cancelled){setUsername(current=>current||value);setSuggested(true);}}).catch(()=>{if(!cancelled)setSuggested(true);});
    return ()=>{cancelled=true;};
  },[screen,lastName,suggested]);

  useEffect(() => { try { const saved = window.localStorage.getItem("jobly-lang") as "fr" | "en" | null; if (saved === "fr" || saved === "en") setLang(saved); } catch {} }, []);

  // Vérification en direct de la disponibilité du username (débouncée) — le
  // système normalise déjà en trim()+toLowerCase() côté lib/auth.ts, donc
  // "Kenzi", "KENZI" et " kenzi " sont traités comme un seul et même username.
  // 15/09/2026 : même règle que app/onboarding/page.tsx — seule l'unicité du
  // username compte désormais, plus de contrainte de format.
  useEffect(() => {
    if (screen !== "signup-password") return;
    const value = username.trim();
    if (!value) { setUsernameStatus("idle"); return; }
    setUsernameStatus("checking");
    const handle = setTimeout(async () => {
      try {
        const available = await checkUsernameAvailable(value);
        setUsernameStatus(available ? "available" : "taken");
      } catch {
        // Un échec réseau/API ponctuel ne doit pas bloquer silencieusement le
        // coche canari : on retente une fois avant d'abandonner en "idle".
        try {
          const available = await checkUsernameAvailable(value);
          setUsernameStatus(available ? "available" : "taken");
        } catch { setUsernameStatus("idle"); }
      }
    }, 420);
    return () => clearTimeout(handle);
  }, [username, screen]);

  const reset = () => { setMessage(""); setBusy(false); setResendBusy(false); setOtp(""); };

  // Filet de sécurité (14/09/2026) : si l'utilisateur clique quand même sur un
  // lien reçu par e-mail (au lieu de saisir le code sur cet écran), Supabase
  // ouvre /auth/callback dans un NOUVEL onglet et y crée la session. Comme ce
  // nouvel onglet écrit dans localStorage, le navigateur émet un évènement
  // "storage" que ce premier onglet (resté figé sur signup-otp) peut capter
  // via onAuthStateChange. On ne bloque donc plus sur la saisie du code : dès
  // qu'une session valide pour le même e-mail apparaît, on avance tout seul.
  useEffect(() => {
    if (screen !== "signup-otp") return;
    const supabase = getSupabaseClient();
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const sessionEmail = session?.user?.email?.trim().toLowerCase();
      if (sessionEmail && sessionEmail === email.trim().toLowerCase() && !otpInFlight.current && !nativeOtpVerified.current) {
        goTo("signup-password");
        setMessage("E-mail vérifié (lien ouvert dans un autre onglet). Choisis maintenant ton username et ton mot de passe.");
      }
    });
    return () => { sub.subscription.unsubscribe(); };
  }, [screen, email]);

  async function google() { setBusy(true); setMessage(""); try { await signInWithGoogle(); } catch (e) { setMessage(e instanceof Error ? e.message : "Connexion Google impossible."); setBusy(false); } }
  async function login(input?: { identifier: string; secret: string; keep: boolean; onError: (message: string) => void }) {
    const id = (input?.identifier ?? username).trim();
    const secret = input?.secret ?? password;
    const report = (value: string) => { setMessage(value); input?.onError(value); };
    if (!id || id.length > 40) return report("Entre un username valide (1 à 40 caractères).");
    if (!secret) return report("Entre ton mot de passe.");
    if (loginInFlight.current) return report("Connexion en cours.");
    loginInFlight.current = true;
    setBusy(true); setMessage("");
    try {
      setRememberMe(input?.keep ?? rememberMe);
      await loginWithUsernamePassword(id, secret);
      const afterLogin = window.sessionStorage.getItem("jobly:after-login");
      if (afterLogin) { window.sessionStorage.removeItem("jobly:after-login"); window.location.assign(afterLogin); }
      else { window.location.assign((window.localStorage.getItem("jobly:last-ecosystem") === "recruiter") ? "/recruiter" : (window.localStorage.getItem("jobly:last-ecosystem") === "partner") ? "/partner" : (window.localStorage.getItem("jobly:last-ecosystem") === "talent") ? "/career-brain" : "/ecosystem"); }
    } catch (e) { report(e instanceof Error ? e.message : "Connexion impossible."); }
    finally { loginInFlight.current = false; setBusy(false); }
  }

  // Android opts in explicitly from the current login screen. Browser and old APK paths remain unchanged.
  type NativeLoginBridge = { postMessage: (data: string) => void; onmessage: ((event: MessageEvent) => void) | null };
  function nativeLoginBridge(): NativeLoginBridge | undefined {
    return (window as unknown as { joblyNativeLogin?: NativeLoginBridge }).joblyNativeLogin;
  }
  useEffect(() => {
    const bridge = nativeLoginBridge();
    const permitted = screen === "login" && displayLanguage === "fr" && typeof bridge?.postMessage === "function" &&
      typeof window.crypto?.randomUUID === "function" && window.top === window &&
      location.pathname === "/" && (location.search === "" || location.search === "?screen=login") && !location.hash;
    setNativeLoginAvailable(permitted);
    if (!permitted || !bridge) return;
    bridge.onmessage = (event) => {
      try {
        const data = JSON.parse(String(event.data));
        if (data.type !== "submit" || !nativeLoginNonce.current || data.nonce !== nativeLoginNonce.current ||
            typeof data.identifier !== "string" || typeof data.secret !== "string" || typeof data.keep !== "boolean") return;
        const nonce = data.nonce as string;
        const report = (message: string) => {
          if (nativeLoginNonce.current === nonce) bridge.postMessage(JSON.stringify({ type: "error", nonce, message }));
        };
        void login({ identifier: data.identifier, secret: data.secret, keep: data.keep, onError: report });
      } catch { /* Ignore malformed messages; never log credentials. */ }
    };
    return () => {
      const nonce = nativeLoginNonce.current;
      nativeLoginNonce.current = null;
      bridge.onmessage = null;
      if (nonce) { try { bridge.postMessage(JSON.stringify({ type: "close", nonce })); } catch {} }
    };
    // Input is explicitly supplied for native submissions; use the same existing session path.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, displayLanguage]);

  function openNativeLogin() {
    const bridge = nativeLoginBridge();
    if (!bridge || loginInFlight.current || busy || !nativeLoginAvailable) return;
    const nonce = window.crypto.randomUUID();
    nativeLoginNonce.current = nonce;
    try { bridge.postMessage(JSON.stringify({ type: "open", nonce })); }
    catch { nativeLoginNonce.current = null; }
  }
  type SignupDetails = {firstName:string;lastName:string;phone:string;country:string;email:string};
  async function startSignup(input?: SignupDetails, report?: (message:string)=>void, onAccepted?: (email:string)=>void) {
    const fail = (message:string) => {setMessage(message); report?.(message);};
    if (signupRequestInFlight.current) return fail("Demande déjà en cours.");
    const details = input ?? {firstName,lastName,phone,country:country.code,email};
    const selected = COUNTRIES.find(c=>c.code===details.country);
    const raw = details.phone.replace(/\D/g,"");
    const digits = raw.length>1 && raw.startsWith("0") ? raw.slice(1) : raw;
    if (!details.firstName.trim() || !details.lastName.trim()) return fail("Nom et prénom sont obligatoires.");
    if (!isValidEmail(details.email)) return fail("Entre une adresse e-mail valide.");
    if (!selected || !(selected.code==="CM" ? /^6\d{8}$/.test(digits) : digits.length>=6&&digits.length<=15)) return fail("Entre un numéro de téléphone valide.");
    signupRequestInFlight.current = true; setBusy(true); setMessage("");
    try {
      writeSignupDraft({ firstName: details.firstName.trim(), lastName: details.lastName.trim(), phone: selected.dialCode+digits, country: selected.code, email: details.email });
      await requestEmailOtp(details.email);
      setFirstName(details.firstName);setLastName(details.lastName);setPhone(details.phone);setCountry(selected);setEmail(details.email);
      if (onAccepted) onAccepted(details.email); else goTo("signup-otp");
      setMessage("Code envoyé par e-mail. Vérifie ta boîte Gmail / e-mail.");
    } catch (e) { fail(e instanceof Error ? e.message : "Impossible d'envoyer le code."); } finally { signupRequestInFlight.current=false;setBusy(false); }
  }
  function nativeDetailsBridge(): NativeLoginBridge | undefined {return (window as unknown as {joblyNativeSignupDetails?: NativeLoginBridge}).joblyNativeSignupDetails;}
  useEffect(()=>{
    const bridge=nativeDetailsBridge();
    const permitted=screen==="signup"&&displayLanguage==="fr"&&typeof bridge?.postMessage==="function"&&typeof window.crypto?.randomUUID==="function"&&window.top===window&&location.pathname==="/"&&["","?screen=login","?screen=signup"].includes(location.search)&&!location.hash;
    setNativeDetailsAvailable(permitted);
    if(!permitted||!bridge)return;
    bridge.onmessage=(event)=>{
      try {
        const data=JSON.parse(String(event.data));
        const nonce=nativeDetailsNonce.current;
        if(!nonce||data.nonce!==nonce)return;
        const send=(type:string,message?:string)=>{if(nativeDetailsNonce.current===nonce){try{bridge.postMessage(JSON.stringify({type,nonce,message}));}catch{/* document no longer available */}}};
        if(signupRequestInFlight.current||otpInFlight.current||signupFinishInFlight.current)return;
        if(data.type==="cancel"||data.type==="continue"){
          if(nativeDetailsVerified.current)goTo("signup-password");
          else if(nativeDetailsEmail.current)goTo("signup-otp");
          else if(data.type==="cancel"){
            const v=data.details;
            if(v&&["firstName","lastName","phone","country","email"].every(k=>typeof v[k]==="string")&&v.firstName.length<=120&&v.lastName.length<=120&&v.phone.length<=15&&v.email.length<=254){
              const selected=COUNTRIES.find(c=>c.code===v.country);
              if(selected){setFirstName(v.firstName);setLastName(v.lastName);setPhone(v.phone.replace(/\D/g,""));setCountry(selected);setEmail(v.email);}
            }
          }
          nativeDetailsNonce.current=null;nativeDetailsEmail.current="";nativeDetailsInput.current=null;nativeDetailsVerified.current=false;return;
        }
        if(data.type==="submit"&&!nativeDetailsEmail.current){
          const v=data.details;
          if(!v||!["firstName","lastName","phone","country","email"].every(k=>typeof v[k]==="string")||v.firstName.length>120||v.lastName.length>120||v.phone.length>15||v.email.length>254)return;
          void startSignup(v,(message)=>send("error",message),(acceptedEmail)=>{
            if(nativeDetailsNonce.current!==nonce)return;
            nativeDetailsEmail.current=acceptedEmail;nativeDetailsInput.current=v;send("accepted");
          });return;
        }
        if(data.type==="finish"){
          const d=nativeDetailsInput.current;
          if(!JOBLY_IDENTITY_V2||!nativeDetailsVerified.current||!d||!nativeDetailsEmail.current||
             typeof data.identifier!=="string"||data.identifier.length>40||typeof data.password!=="string"||
             typeof data.confirmation!=="string"||data.password.length>128||data.confirmation.length>128||data.privacyAccepted!==true){
            send("identity-error");return;
          }
          const selected=COUNTRIES.find(c=>c.code===d.country);
          if(!selected){send("identity-error");return;}
          let nativePhoto:File|null=null;
          try {
            if(data.photoJpeg!==undefined){
              if(typeof data.photoJpeg!=="string"||data.photoJpeg.length>699052||!data.photoJpeg.length||data.photoJpeg.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(data.photoJpeg))throw Error("invalid photo");
              const binary=atob(data.photoJpeg);
              if(binary.length<4||binary.length>512*1024||binary.charCodeAt(0)!==255||binary.charCodeAt(1)!==216||binary.charCodeAt(binary.length-2)!==255||binary.charCodeAt(binary.length-1)!==217)throw Error("invalid JPEG");
              nativePhoto=new File([Uint8Array.from(binary,ch=>ch.charCodeAt(0))],"profile.jpg",{type:"image/jpeg"});
            }
          }catch{send("identity-error");return;}
          const raw=d.phone.replace(/\D/g,"");
          const digits=raw.length>1&&raw.startsWith("0")?raw.slice(1):raw;
          void finishSignup({firstName:d.firstName,lastName:d.lastName,email:nativeDetailsEmail.current,phone:selected.dialCode+digits,
            country:d.country,username:data.identifier,password:data.password,passwordConfirmation:data.confirmation,privacyAccepted:true,photo:nativePhoto},
            ()=>send("identity-error"),()=>send("finished"),true);
          return;
        }
        if(!nativeDetailsEmail.current||nativeDetailsVerified.current||!["verify","resend"].includes(data.type))return;
        if(data.type==="verify"&&!isProviderEmailOtp(data.code))return;
        otpInFlight.current=true;setBusy(true);setMessage("");
        void (async()=>{
          try{
            const email=nativeDetailsEmail.current;
            if(data.type==="verify"){
              const verified=await verifyEmailOtp(email,data.code);
              if(!verified.session||verified.session.user.email?.trim().toLowerCase()!==email.trim().toLowerCase())throw new Error("Code incorrect ou expiré.");
              if(nativeDetailsNonce.current!==nonce)return;
              nativeDetailsVerified.current=true;setOtp("");
              bridge.postMessage(JSON.stringify({type:"verified",nonce,identityEnabled:JOBLY_IDENTITY_V2}));
              if(JOBLY_IDENTITY_V2&&nativeDetailsInput.current){
                void suggestJoblyIdentifier(nativeDetailsInput.current.lastName).then(value=>send("suggestion",value)).catch(()=>{});
              }
            }else{await requestEmailOtp(email);setOtp("");send("resent");}
          }catch{send("error",data.type==="verify"?"Code incorrect ou expiré.":"Impossible de renvoyer le code.");}
          finally{otpInFlight.current=false;setBusy(false);}
        })();
      }catch{/* no personal data logged */}
    };
    return()=>{const nonce=nativeDetailsNonce.current;nativeDetailsNonce.current=null;nativeDetailsEmail.current="";nativeDetailsInput.current=null;nativeDetailsVerified.current=false;bridge.onmessage=null;if(nonce){try{bridge.postMessage(JSON.stringify({type:"close",nonce}));}catch{}}};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[screen,displayLanguage]);
  function openNativeDetails(){
    const bridge=nativeDetailsBridge();if(!bridge||!nativeDetailsAvailable||busy||signupRequestInFlight.current)return;
    const nonce=window.crypto.randomUUID();nativeDetailsNonce.current=nonce;nativeDetailsEmail.current="";nativeDetailsInput.current=null;nativeDetailsVerified.current=false;
    try{bridge.postMessage(JSON.stringify({type:"open",nonce,country:country.code,details:{firstName:firstName.slice(0,120),lastName:lastName.slice(0,120),phone:phone.slice(0,15),email:email.slice(0,254)}}));}catch{nativeDetailsNonce.current=null;}
  }
  async function verifySignupOtp() {
    if (otpInFlight.current) return;
    if (!isProviderEmailOtp(otp)) return setMessage("Entre le code de 6 à 10 chiffres reçu par e-mail.");
    otpInFlight.current = true; setBusy(true); setMessage("");
    try { await verifyEmailOtp(email, otp); goTo("signup-password"); setMessage("E-mail vérifié. Choisis maintenant ton identifiant et ton mot de passe."); }
    catch (e) { setMessage(e instanceof Error ? e.message : "Code incorrect ou expiré."); }
    finally { otpInFlight.current = false; setBusy(false); }
  }
  async function resendSignupOtp() {
    if (otpInFlight.current) return;
    if (!isValidEmail(email)) return setMessage("Entre une adresse e-mail valide.");
    otpInFlight.current = true; setResendBusy(true); setMessage("");
    try { await requestEmailOtp(email); setOtp(""); setMessage("Un nouveau code vient d'être envoyé."); }
    catch (e) { setMessage(e instanceof Error ? e.message : "Impossible de renvoyer le code."); }
    finally { otpInFlight.current = false; setResendBusy(false); }
  }
  function nativeOtpBridge(): NativeLoginBridge | undefined { return (window as unknown as {joblyNativeSignupOtp?: NativeLoginBridge}).joblyNativeSignupOtp; }
  useEffect(() => {
    const bridge = nativeOtpBridge();
    const permitted = screen === "signup-otp" && displayLanguage === "fr" && isValidEmail(email) && typeof bridge?.postMessage === "function" && typeof window.crypto?.randomUUID === "function" && window.top === window && location.pathname === "/" && ["", "?screen=login", "?screen=signup"].includes(location.search) && !location.hash;
    setNativeOtpAvailable(permitted);
    if (!permitted || !bridge) return;
    bridge.onmessage = (event) => {
      let data: {type?: string; nonce?: string; code?: string};
      try { data = JSON.parse(String(event.data)); } catch { return; }
      if (!data || !nativeOtpNonce.current || data.nonce !== nativeOtpNonce.current || otpInFlight.current) return;
      const nonce = nativeOtpNonce.current;
      const send = (type: string, message?: string) => { if (nativeOtpNonce.current === nonce) bridge.postMessage(JSON.stringify({type, nonce, message})); };
      if (data.type === "cancel" || data.type === "continue") {
        if (nativeOtpVerified.current) { nativeOtpVerified.current = false; goTo("signup-password"); setMessage("E-mail vérifié. Choisis ton identifiant et ton mot de passe."); }
        nativeOtpNonce.current = null; return;
      }
      if (nativeOtpVerified.current || (data.type !== "verify" && data.type !== "resend")) return;
      if (data.type === "verify" && !isProviderEmailOtp(data.code)) return;
      otpInFlight.current = true; setBusy(true); setMessage("");
      void (async () => {
        try {
          if (data.type === "verify") {
            const verified = await verifyEmailOtp(email, data.code!);
            if (!verified.session || verified.session.user.email?.trim().toLowerCase() !== email.trim().toLowerCase()) throw new Error("Code incorrect ou expiré.");
            if (nativeOtpNonce.current !== nonce) return;
            nativeOtpVerified.current = true; setOtp(""); send("verified");
          } else { await requestEmailOtp(email); setOtp(""); send("resent"); }
        } catch { send("error", data.type === "verify" ? "Code incorrect ou expiré." : "Impossible de renvoyer le code."); }
        finally { otpInFlight.current = false; setBusy(false); }
      })();
    };
    return () => { const nonce = nativeOtpNonce.current; nativeOtpNonce.current = null; nativeOtpVerified.current = false; bridge.onmessage = null; if (nonce) { try { bridge.postMessage(JSON.stringify({type:"close",nonce})); } catch {} } };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, displayLanguage, email]);
  function openNativeOtp() {
    const bridge = nativeOtpBridge();
    if (!bridge || !nativeOtpAvailable || busy || resendBusy || otpInFlight.current) return;
    const nonce = window.crypto.randomUUID(); nativeOtpNonce.current = nonce;
    try { bridge.postMessage(JSON.stringify({type:"open",nonce})); } catch { nativeOtpNonce.current = null; }
  }
  function choosePhoto(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) return setMessage("Choisis une image valide.");
    if (file.size > 8 * 1024 * 1024) return setMessage("La photo doit faire au maximum 8 Mo.");
    const url = URL.createObjectURL(file);
    setCropSource(url); setMessage("");
  }
  function acceptCrop(file: File) {
    setPhoto(file); setPreview(URL.createObjectURL(file)); setCropSource("");
  }
  async function finishSignup(input = {firstName,lastName,email,phone:phoneE164,country:country.code,username,password,passwordConfirmation,privacyAccepted,photo},
    report?: (message:string)=>void, onComplete?: ()=>void, requireVerifiedOwner=false) {
    if (signupFinishInFlight.current) return;
    const {firstName,lastName,email,phone:phoneE164,country:countryCode,username,password,passwordConfirmation,privacyAccepted,photo}=input;
    const fail=(message:string)=>{setMessage(message);report?.(message);};
    // Verrouille immédiatement le bouton pour éviter les doubles soumissions
    // et valide localement les trois prérequis avant tout appel réseau.
    if (!username.trim() || username.trim().length>40) return fail("Choisis un identifiant non vide (40 caractères maximum).");
    const validation=validatePassword(password);
    if (validation) return fail(validation);
    if (JOBLY_IDENTITY_V2 && password !== passwordConfirmation) return fail(ui.passwordMismatch);
    if (!privacyAccepted) return fail("Tu dois accepter la politique de confidentialité.");
    signupFinishInFlight.current = true;
    setBusy(true); setMessage("");
    try {
      if(requireVerifiedOwner){
        const {data}=await getSupabaseClient().auth.getSession();
        if(!data.session||data.session.user.email?.trim().toLowerCase()!==email.trim().toLowerCase()||!data.session.user.email_confirmed_at)
          throw new Error("Session de vérification indisponible.");
      }
      // La vérification d'unicité est toujours refaite au moment critique :
      // l'état affiché "disponible" peut être devenu obsolète entre-temps.
      const usernameAvailable = await checkUsernameAvailable(username.trim());
      if (!usernameAvailable) {
        fail(translations[displayLanguage].usernameTaken);
        return;
      }
      // Vérification HIBP uniquement à la validation finale (pas à chaque frappe),
      // avant toute écriture du profil. Le mot de passe reste dans le navigateur.
      await assertPasswordNotPwned(password);
      // 15/09/2026 : même ordre que dans app/onboarding/page.tsx — le profil
      // est créé AVANT updateUser({ password }), pour ne plus dépendre d'un
      // jeton potentiellement tourné/invalidé par le changement de mot de
      // passe (cause du "Session requise après vérification de l'e-mail.").
      await completeSignupProfile({ firstName, lastName, email, phone: phoneE164, country: countryCode, username, privacyAccepted });
      const { error } = await (await import("../lib/supabase")).getSupabaseClient().auth.updateUser({ password, data: { first_name: firstName.trim(), last_name: lastName.trim(), username: username.trim() } });
      if (error) throw new Error(error.message);
      if (photo) {
        const { data: sessionData } = await getSupabaseClient().auth.getSession();
        if (!sessionData.session) throw new Error("Ta session n'est plus active. Reconnecte-toi puis réessaie.");
        const form = new FormData(); form.append("photo", photo);
        const response = await fetch("/api/auth/profile-photo", { method: "POST", headers: { Authorization: `Bearer ${sessionData.session.access_token}` }, body: form });
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body.message || "La photo n'a pas pu être enregistrée.");
      }
      clearSignupDraft(email);
      setUsername(username);setPassword("");setPasswordConfirmation("");
      onComplete?.();
      setJourneyIndex(0);
      goTo("journey");
    } catch (e) { fail(e instanceof Error ? e.message : "Impossible de finaliser le compte."); } finally { signupFinishInFlight.current = false; setBusy(false); }
  }
  async function forgot() { if (!email.includes("@")) return setMessage("Entre l'adresse e-mail associée à ton compte."); setBusy(true); setMessage(""); try { await requestPasswordReset(email); goTo("reset-sent"); } catch (e) { setMessage(e instanceof Error ? e.message : "Impossible d'envoyer l'e-mail de récupération."); } finally { setBusy(false); } }

  useEffect(()=>{
    if(screen!=="jia-welcome")return;
    const bridge=(window as unknown as {joblyNativeJiaWelcome?:NativeLoginBridge}).joblyNativeJiaWelcome;
    if(!bridge||typeof bridge.postMessage!=="function"||typeof window.crypto?.randomUUID!=="function"||window.top!==window||
      location.pathname!=="/"||!["","?screen=login","?screen=signup"].includes(location.search)||location.hash)return;
    const nonce=window.crypto.randomUUID();
    bridge.onmessage=(event)=>{
      try{
        const d=JSON.parse(String(event.data));
        if(d.nonce!==nonce)return;
        if(d.type==="continue")window.location.assign("/ecosystem");
        else if(d.type==="back")goTo("journey");
      }catch{}
    };
    try{bridge.postMessage(JSON.stringify({type:"open",nonce,language:displayLanguage}));}catch{}
    return()=>{bridge.onmessage=null;try{bridge.postMessage(JSON.stringify({type:"close",nonce}));}catch{}};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[screen,displayLanguage]);

  const policyLinks = <div className="jobly-policy-links">
    <a href="/legal/terms" target="_blank" rel="noopener noreferrer">{translations[displayLanguage].terms}</a>
    <a href="/legal/privacy" target="_blank" rel="noopener noreferrer">{translations[displayLanguage].privacy}</a>
  </div>;
  const isEntry = screen === "welcome" || screen === "login";
  return <main className={`relative isolate flex min-h-[100dvh] w-full flex-col ${isEntry ? "jobly-entry-root" : "overflow-x-hidden bg-off-white dark:bg-[#0A1931] dark:text-white overflow-y-auto"}`}>
    <div className={`relative z-10 flex min-h-0 w-full flex-col gap-0 ${isEntry ? "jobly-entry-flow" : "flex-1"}`}>
      {!isEntry && !["signup", "signup-otp", "signup-password", "forgot", "reset-sent"].includes(screen) && <header className="relative z-20 flex h-[84px] w-full shrink-0 items-start px-4 pt-5 sm:px-8">
        <div className="rounded-2xl bg-white/95 p-2 shadow-2xl">
          <Image src="/jobly-logo-official-transparent.png" alt="JOBLY — Your Career OS" width={400} height={120} className="h-auto w-[150px] object-contain" priority />
        </div>
      </header>}
      {isEntry && (
        <AuthExperienceShell
          appearance="login-editorial"
          language={displayLanguage}
          eyebrow={ui.account}
          title={translations[displayLanguage].loginTitle}
          description={translations[displayLanguage].loginSubtitle}
          entryHeading={
            <h2 className="jobly-entry-headline">{translations[displayLanguage].title.split("\n").map((line, i) => <span key={i} className={i === 1 ? "jobly-entry-highlight" : undefined}>{line}</span>)}</h2>
          }
          entryMessages={
            <div className="jobly-entry-floating-messages" aria-live="off">
              {HOME_HEADLINES.map((phrase, i) => {
                const current = headlineIndex % HOME_HEADLINES.length;
                const active = i === current;
                const distance = (current - i + HOME_HEADLINES.length) % HOME_HEADLINES.length;
                const slot = ((headlineIndex - distance) % 3 + 3) % 3;
                return <p key={i} data-kind={phrase.kind} data-slot={slot} aria-hidden={!active} className={`jobly-entry-floating-tip ${active ? "jobly-tip-current" : "jobly-tip-hidden"}`}>{displayLanguage==="fr"||displayLanguage==="en"?phrase[displayLanguage]:ENTRY_HEADLINES[displayLanguage][i]}</p>;
              })}
            </div>
          }
          entryVisual={
            <>
              <div className="jobly-entry-benefits">
                {BENEFITS[lang].map(({ Icon, kind, iconClass },i) => {
                  const localized=displayLanguage==="fr"||displayLanguage==="en"?BENEFITS[displayLanguage][i]:ENTRY_BENEFITS[displayLanguage][i];const {title,subtitle}=localized;
                  const metric = kind === "offers" ? homeStats?.offersCount ?? null : kind === "talents" ? homeStats?.talentsCount ?? null : null;
                  const displayedMetric = metric;
                  return <div key={title} className="jobly-entry-benefit">
                    <Icon className={`jobly-entry-benefit-icon ${iconClass}`} />
                    <div><p className="jobly-entry-benefit-title">{title}</p>{displayedMetric !== null && <span className="jobly-entry-metric"><AnimatedCounter value={displayedMetric} locale={displayLanguage} /></span>}<p className="jobly-entry-benefit-detail">{subtitle}</p></div>
                  </div>;
                })}
              </div>
            </>
          }
          headerAction={
            <>
              <div role="group" aria-label="Choisir la langue / Choose language" className="jobly-entry-language">
                {CORE_LANGUAGES.map((language) => <button key={language} type="button" aria-label={AFRICA_LANGUAGES[language]} aria-pressed={displayLanguage === language} onClick={() => { setDisplayLanguage(language); if(language==="fr"||language==="en")setLang(language);setHeadlineIndex(0); }} className="jobly-entry-language-option">{language.toUpperCase()}</button>)}
              </div>
              <button type="button" onClick={toggleDarkMode} aria-label={darkMode ? ui.darkOff : ui.darkOn} className="jobly-login-theme-toggle">
                {darkMode ? <Sun aria-hidden size={20}/> : <Moon aria-hidden size={20}/>}
              </button>
            </>
          }
          footer={
            <p className="jobly-login-register-copy">
              {translations[displayLanguage].noAccount}{" "}
              <button type="button" disabled={busy} onClick={() => { reset(); goTo("signup"); }} className="jobly-login-register">{displayLanguage === "fr" ? "Créer un compte" : translations[displayLanguage].create}</button>
            </p>
          }
        >
          <form className="jobly-login-form" onSubmit={(e) => { e.preventDefault(); login(); }}>
            <label className="block">
              <span className="jobly-login-label">{translations[displayLanguage].username}</span>
              <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder={JOBLY_IDENTITY_V2?"JB-MENDOMO":"ex. Kenzi"} autoComplete="username" autoCapitalize="none" spellCheck={false} required className="jobly-login-input" />
            </label>
            <label className="block">
              <span className="jobly-login-label">{translations[displayLanguage].password}</span>
              <div className="jobly-login-password">
                <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required className="jobly-login-password-input" placeholder="••••••••" />
                <button type="button" aria-label={showPassword ? ui.hidePassword : ui.showPassword} onClick={() => setShowPassword((value) => !value)} className="jobly-login-eye"><EyeIcon open={showPassword} /></button>
              </div>
            </label>

            <div className="jobly-login-options">
              <label className="jobly-login-remember">
                <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMeState(e.target.checked)} className="h-4 w-4 rounded accent-[#FFD60A]" />
                {ui.remember}
              </label>
              <button type="button" onClick={() => { setMessage(""); goTo("forgot"); }} className="jobly-login-recover">{translations[displayLanguage].forgot}</button>
            </div>

            <button type="submit" disabled={busy} aria-busy={busy} className="jobly-login-submit">
              {busy ? ui.signing : `${translations[displayLanguage].login} →`}
            </button>

            {nativeLoginAvailable && <button type="button" disabled={busy} onClick={openNativeLogin} className="jobly-login-recover text-center">Connexion Android</button>}
            {process.env.NEXT_PUBLIC_JOBLY_MANAGED_ACTIVATION_ENABLED==="true" && <a href="/auth/activation" className="jobly-login-recover text-center">{ui.temporary}</a>}
            <div className="jobly-login-divider" aria-hidden="true">
              <span className="jobly-login-divider-line" />
              <span className="jobly-login-divider-text">{translations[displayLanguage].or}</span>
              <span className="jobly-login-divider-line" />
            </div>

            <button type="button" onClick={google} disabled={busy} className="jobly-login-google">
              <GoogleIcon className="h-5 w-5" />
              {translations[displayLanguage].google}
            </button>
            <p className="jobly-login-google-note">{ui.googleNote}</p>
            {policyLinks}
            <Link className="jobly-download-link" href="/download">{({fr:"Installer Jobly",en:"Install Jobly",ar:"تثبيت Jobly",pt:"Instalar Jobly",es:"Instalar Jobly",sw:"Sakinisha Jobly"})[displayLanguage]}</Link>

            {message && <div role="alert" aria-live="assertive" className="jobly-login-error">{message}</div>}
          </form>
        </AuthExperienceShell>
      )}

      {screen === "signup" && (
        <AuthExperienceShell
          language={displayLanguage}
          eyebrow={ui.join}
          title={translations[displayLanguage].signupTitle}
          description={translations[displayLanguage].signupSubtitle}
          step={1}
          stepLabel={ui.details}
          footer={
            <p className="text-center text-[13px] text-[#6E7A8C] dark:text-slate-300">
              {ui.already}{" "}
              <button type="button" onClick={() => { reset(); goTo("login"); }} className="font-extrabold text-[#2457A7] underline-offset-4 hover:underline dark:text-[#91B7FF]">{translations[displayLanguage].login}</button>
            </p>
          }
        >
          <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); startSignup(); }}>
            {nativeDetailsAvailable && <button type="button" disabled={busy} onClick={openNativeDetails} className="min-h-12 text-blue-700 underline">Inscription sur Android</button>}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-[12px] font-bold text-[#344258] dark:text-slate-200">{translations[displayLanguage].lastName}</span>
                <input value={lastName} onChange={(e) => setLastName(e.target.value)} autoComplete="family-name" required placeholder="BITSEKI" className="h-[52px] w-full rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 text-[14px] text-[#0A1931] outline-none transition placeholder:text-[#A4ADBA] focus:border-[#2457A7] focus:bg-white focus:ring-4 focus:ring-[#2457A7]/10 dark:border-white/10 dark:bg-white/5 dark:text-white" />
              </label>
              <label className="block">
                <span className="mb-2 block text-[12px] font-bold text-[#344258] dark:text-slate-200">{translations[displayLanguage].firstName}</span>
                <input value={firstName} onChange={(e) => setFirstName(e.target.value)} autoComplete="given-name" required placeholder="MAYAKA" className="h-[52px] w-full rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 text-[14px] text-[#0A1931] outline-none transition placeholder:text-[#A4ADBA] focus:border-[#2457A7] focus:bg-white focus:ring-4 focus:ring-[#2457A7]/10 dark:border-white/10 dark:bg-white/5 dark:text-white" />
              </label>
            </div>
            <label className="block">
              <span className="mb-2 block text-[12px] font-bold text-[#344258] dark:text-slate-200">{translations[displayLanguage].phone}</span>
              <div className="flex h-[52px] items-center rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 transition focus-within:border-[#2457A7] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#2457A7]/10 dark:border-white/10 dark:bg-white/5 dark:focus-within:bg-white/10">
                <CountryPicker country={country} placeholder={translations[displayLanguage].countrySearch} onChange={(value) => { setCountry(value); setPhone(""); }} />
                <span className="mx-2 h-6 w-px bg-[#E2E8F0] dark:bg-white/10" />
                <input value={formatPhoneDisplay(phone, country.code)} onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 15))} inputMode="tel" autoComplete="tel" required placeholder={country.code === "CM" ? "6 12 34 56 78" : "Numéro"} className="min-w-0 w-full bg-transparent text-[14px] text-[#0A1931] outline-none dark:text-white" />
              </div>
            </label>
            <label className="block">
              <span className="mb-2 block text-[12px] font-bold text-[#344258] dark:text-slate-200">{translations[displayLanguage].email}</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} inputMode="email" autoComplete="email" required placeholder="vous@exemple.com" className="h-[52px] w-full rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 text-[14px] text-[#0A1931] outline-none transition placeholder:text-[#A4ADBA] focus:border-[#2457A7] focus:bg-white focus:ring-4 focus:ring-[#2457A7]/10 dark:border-white/10 dark:bg-white/5 dark:text-white" />
            </label>
            <button type="submit" disabled={busy} aria-busy={busy} className="mt-2 flex h-[54px] w-full items-center justify-center rounded-2xl bg-[#FFD60A] px-5 text-[14px] font-extrabold text-[#0A1931] shadow-[0_10px_24px_rgba(255,214,10,0.22)] transition hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60">{busy ? ui.sendingCode : translations[displayLanguage].continue + " →"}</button>
            {message && <div role="status" aria-live="polite" className="rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-center text-[12px] font-semibold leading-5 text-blue-800">{message}</div>}
          </form>
        </AuthExperienceShell>
      )}

      {screen === "signup-otp" && (
        <AuthExperienceShell
          language={displayLanguage}
          eyebrow={ui.verifyEmail}
          title={translations[displayLanguage].verifyTitle}
          description={`${translations[displayLanguage].verifyText} ${email}.`}
          step={2}
          stepLabel={ui.verification}
          footer={<p className="text-center text-[12px] text-[#8792A2]">{ui.emailLinked}</p>}
        >
          <form className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); verifySignupOtp(); }}>
            {nativeOtpAvailable && <button type="button" disabled={busy || resendBusy} onClick={openNativeOtp} className="min-h-12 text-blue-700 underline">Vérification sur Android</button>}
            <div className="relative rounded-2xl border border-[#DDE5EF] bg-[#F8FAFC] p-3 transition focus-within:border-[#2457A7] focus-within:ring-4 focus-within:ring-[#2457A7]/10 dark:border-white/10 dark:bg-white/5">
              <div className="grid gap-1" style={{gridTemplateColumns:`repeat(${Math.max(EMAIL_OTP_MIN_LENGTH,otp.length)}, minmax(0, 1fr))`}} aria-hidden="true">
                {Array.from({ length: Math.max(EMAIL_OTP_MIN_LENGTH,otp.length) }, (_, index) => (
                  <span key={index} className={`grid h-[54px] min-w-0 place-items-center rounded-lg border text-base sm:text-xl font-extrabold text-[#0A1931] dark:text-white ${otp[index] ? "border-[#FFD60A] bg-white dark:bg-white/10" : "border-[#E4EAF2] bg-white/70 dark:border-white/10 dark:bg-white/5"}`}>{otp[index] || "·"}</span>
                ))}
              </div>
              <input value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, EMAIL_OTP_MAX_LENGTH))} inputMode="numeric" autoComplete="one-time-code" maxLength={EMAIL_OTP_MAX_LENGTH} required aria-label={translations[displayLanguage].codePlaceholder} className="absolute inset-0 h-full w-full cursor-text opacity-[0.015]" />
            </div>
            <button type="submit" disabled={busy || !isProviderEmailOtp(otp)} aria-busy={busy} className="flex h-[54px] w-full items-center justify-center rounded-2xl bg-[#FFD60A] text-[14px] font-extrabold text-[#0A1931] shadow-[0_10px_24px_rgba(255,214,10,0.22)] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50">{busy ? ui.checking : translations[displayLanguage].verify + " →"}</button>
            <div className="text-center">
              <p className="text-[12px] text-[#8792A2]">{ui.noCode}</p>
              <button type="button" onClick={resendSignupOtp} disabled={busy || resendBusy} className="mt-1 text-[12px] font-extrabold text-[#2457A7] hover:underline disabled:opacity-50 dark:text-[#91B7FF]">{resendBusy ? ui.sending : translations[displayLanguage].resend}</button>
            </div>
            {message && <div role="status" aria-live="polite" className="rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-center text-[12px] font-semibold leading-5 text-blue-800">{message}</div>}
          </form>
        </AuthExperienceShell>
      )}

      {screen === "signup-password" && (
        <AuthExperienceShell
          language={displayLanguage}
          eyebrow={ui.secure}
          title={translations[displayLanguage].finalTitle}
          description={translations[displayLanguage].finalSubtitle}
          step={3}
          stepLabel={ui.access}
        >
          <div className="mb-5 flex items-center gap-4 rounded-2xl border border-[#E8EDF4] bg-[#F8FAFC] p-3 dark:border-white/10 dark:bg-white/5">
            <label className="group relative block shrink-0 cursor-pointer">
              <span className="relative grid h-[64px] w-[64px] place-items-center overflow-hidden rounded-2xl border-2 border-[#FFD60A] bg-[#FFF8D8] text-[#2457A7]">
                {preview ? <img src={preview} alt="Photo de profil" className="h-full w-full object-cover" /> : <CameraIcon />}
              </span>
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => choosePhoto(e.target.files?.[0])} />
            </label>
            <div className="min-w-0">
              <p className="text-[12px] font-extrabold text-[#1D2C42] dark:text-white">Personnalise ton espace</p>
              <p className="mt-1 text-[11px] leading-5 text-[#8792A2] dark:text-slate-400">Ajoute une photo maintenant ou plus tard depuis ton profil.</p>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <label className="block">
              <span className="mb-2 block text-[12px] font-bold text-[#344258] dark:text-slate-200">{translations[displayLanguage].username}</span>
              <div className="relative">
                <input value={username} onChange={(e) => setUsername(e.target.value.replace(/\s/g, "").slice(0, 40))} autoComplete="username" placeholder={JOBLY_IDENTITY_V2?"JB-MENDOMO":"Kenzi"} aria-invalid={usernameStatus === "taken"} required className={`h-[52px] w-full rounded-2xl border bg-[#F8FAFC] px-4 pr-11 text-[14px] font-semibold text-[#0A1931] outline-none transition focus:ring-4 focus:ring-[#2457A7]/10 dark:bg-white/5 dark:text-white ${usernameStatus === "taken" ? "border-red-400" : usernameStatus === "available" ? "border-[#FFD60A]" : "border-[#E2E8F0] focus:border-[#2457A7] dark:border-white/10"}`} />
                {usernameStatus === "available" && <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#16834B]" aria-hidden="true">✓</span>}
                {usernameStatus === "checking" && <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[11px] text-slate-400" aria-hidden="true">…</span>}
              </div>
              <p className="mt-1.5 text-[10px] text-[#929EAE]">{JOBLY_IDENTITY_V2?(ui.prefix):translations[displayLanguage].usernameFormatHint}</p>
              {usernameStatus === "taken" && <p className="mt-1 text-[11px] font-bold text-red-600" role="alert">{translations[displayLanguage].usernameTaken}</p>}
            </label>

            <label className="block">
              <span className="mb-2 block text-[12px] font-bold text-[#344258] dark:text-slate-200">{translations[displayLanguage].password}</span>
              <div className="flex h-[52px] items-center rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 transition focus-within:border-[#2457A7] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#2457A7]/10 dark:border-white/10 dark:bg-white/5 dark:focus-within:bg-white/10">
                <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required className="w-full bg-transparent text-[14px] text-[#0A1931] outline-none dark:text-white" placeholder="••••••••" />
                <button type="button" aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"} onClick={() => setShowPassword((value) => !value)} className="ml-3 text-slate-400"><EyeIcon open={showPassword} /></button>
              </div>
            </label>
            {JOBLY_IDENTITY_V2 ? <><label className="block"><span className="mb-2 block text-sm font-bold">{ui.confirmPassword}</span><input type={showPassword?"text":"password"} value={passwordConfirmation} onChange={e=>setPasswordConfirmation(e.target.value)} autoComplete="new-password" className="h-[52px] w-full rounded-2xl border border-slate-300 bg-white px-4 text-slate-900" required /></label><p className="text-xs">{ui.passwordRule}</p></> : <PasswordStrengthGauge password={password} />}
            <p className="text-[10px] leading-[1.45] text-[#8792A2] dark:text-slate-400">{translations[displayLanguage].conditions}</p>
            {policyLinks}
            <label className="flex items-start gap-2.5 text-[11px] leading-5 text-[#647184] dark:text-slate-300">
              <input type="checkbox" checked={privacyAccepted} onChange={(e) => setPrivacyAccepted(e.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-[#FFD60A]" />
              <span>{translations[displayLanguage].accept}</span>
            </label>
            <button type="button" onClick={()=>void finishSignup()} disabled={busy} aria-busy={busy} className="flex h-[54px] w-full items-center justify-center rounded-2xl bg-[#FFD60A] text-[14px] font-extrabold text-[#0A1931] shadow-[0_10px_24px_rgba(255,214,10,0.22)] transition hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-50">{busy ? ui.creating : translations[displayLanguage].signup + " →"}</button>
            {message && <div role="alert" aria-live="assertive" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-center text-[12px] font-semibold leading-5 text-red-700">{message}</div>}
          </div>
        </AuthExperienceShell>
      )}

{cropSource && <Cropper src={cropSource} onCancel={() => setCropSource("")} onConfirm={acceptCrop} />}

      {screen === "journey" && (() => {
        const slide = JOURNEY_SLIDES[journeyIndex];
        const isLast = journeyIndex === JOURNEY_SLIDES.length - 1;

        // Navigation tactile : un balayage horizontal (gauche/droite) fait
        // exactement la même chose que le bouton "Suivant" / retour.
        // `pan-y` laisse le défilement vertical au navigateur et évite de
        // transformer un mouvement vertical accidentel en changement de slide.
        function handleJourneyPointerDown(e: React.PointerEvent<HTMLElement>) {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          journeyPointerRef.current = { x: e.clientX, y: e.clientY, time: Date.now() };
        }

        function handleJourneyPointerUp(e: React.PointerEvent<HTMLElement>) {
          const start = journeyPointerRef.current;
          journeyPointerRef.current = null;
          if (!start) return;

          const dx = e.clientX - start.x;
          const dy = e.clientY - start.y;
          const elapsed = Math.max(Date.now() - start.time, 1);
          const distance = Math.abs(dx);
          const velocity = distance / elapsed;
          const isHorizontal = distance >= 55 && distance > Math.abs(dy) * 1.2;
          const isFastEnough = velocity >= 0.18 || distance >= 90;
          if (!isHorizontal || !isFastEnough) return;

          if (dx < 0) {
            if (isLast) goTo("jia-welcome");
            else setJourneyIndex((i) => Math.min(i + 1, JOURNEY_SLIDES.length - 1));
          } else {
            setJourneyIndex((i) => Math.max(i - 1, 0));
          }
        }

        return (
          <section
            className="mx-auto flex w-full max-w-[420px] flex-1 flex-col py-4"
            onPointerDown={handleJourneyPointerDown}
            onPointerUp={handleJourneyPointerUp}
            onPointerCancel={() => { journeyPointerRef.current = null; }}
            style={{ touchAction: "pan-y" }}
          >
            <div className="mb-2 flex items-center justify-end">
              <button type="button" onClick={() => goTo("jia-welcome")} className="text-[13px] font-bold text-slate-400">Passer</button>
            </div>
            <AnimatePresence mode="wait">
              <motion.div key={journeyIndex} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.32, ease: "easeOut" }} className="flex flex-1 flex-col items-center justify-center text-center">
                <div className="mb-6 flex h-40 w-40 items-center justify-center rounded-[32px] text-[64px]" style={{ background: slide.tint }} aria-hidden="true">{slide.emoji}</div>
                <h2 className="mb-2 px-2 text-[24px] font-extrabold leading-tight text-navy">{slide.title}</h2>
                <p className="max-w-[300px] text-sm text-jobly-gray">{slide.subtitle}</p>
              </motion.div>
            </AnimatePresence>
            <div className="my-5 flex items-center justify-center gap-2" role="tablist" aria-label="Progression">
              {JOURNEY_SLIDES.map((s, i) => (
                <span key={s.title} className="h-2 rounded-full transition-all" style={{ width: i === journeyIndex ? 22 : 8, background: i === journeyIndex ? slide.accent : "#E2E8F0" }} />
              ))}
            </div>
            <p className="mb-2 text-center text-[10px] font-semibold text-slate-400" aria-hidden="true">Glisse vers la gauche pour continuer · vers la droite pour revenir</p>
            <button
              type="button"
              onClick={() => isLast ? goTo("jia-welcome") : setJourneyIndex((i) => i + 1)}
              className="h-[52px] w-full rounded-2xl font-extrabold text-white"
              style={{ background: "#214BFF" }}
            >{isLast ? "C'est parti →" : "Suivant →"}</button>
          </section>
        );
      })()}

      {screen === "jia-welcome" && (
        <JiaFirstWelcome language={displayLanguage} onContinue={() => window.location.assign("/ecosystem")} onBack={() => goTo("journey")} />
      )}

            {screen === "forgot" && (
        <AuthExperienceShell
          language={displayLanguage}
          eyebrow={ui.recover}
          title={translations[displayLanguage].forgotTitle}
          description={translations[displayLanguage].forgotText}
          headerAction={
            <button type="button" onClick={toggleDarkMode} aria-label={darkMode ? "Désactiver le mode nuit" : "Activer le mode nuit"} className="grid h-10 w-10 place-items-center rounded-xl border border-[#E8EDF4] bg-white text-base shadow-sm dark:border-white/10 dark:bg-white/10 dark:text-white">{darkMode ? "☀️" : "🌙"}</button>
          }
        >
          <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); forgot(); }}>
            <label className="block">
              <span className="mb-2 block text-[12px] font-bold text-[#344258] dark:text-slate-200">{translations[displayLanguage].email}</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} inputMode="email" autoComplete="email" required placeholder="vous@exemple.com" className="h-[54px] w-full rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 text-[14px] text-[#0A1931] outline-none transition placeholder:text-[#A4ADBA] focus:border-[#2457A7] focus:bg-white focus:ring-4 focus:ring-[#2457A7]/10 dark:border-white/10 dark:bg-white/5 dark:text-white" />
            </label>
            <button type="submit" disabled={busy} aria-busy={busy} className="mt-1 flex h-[54px] w-full items-center justify-center rounded-2xl bg-[#FFD60A] text-[14px] font-extrabold text-[#0A1931] transition hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60">{busy ? ui.sending : translations[displayLanguage].reset + " →"}</button>
            <button type="button" disabled={busy} onClick={() => { setMessage(""); goTo("login"); }} className="h-11 text-[12px] font-extrabold text-[#2457A7] hover:underline dark:text-[#91B7FF] disabled:cursor-not-allowed disabled:opacity-60">← {translations[displayLanguage].backLogin}</button>
            {process.env.NEXT_PUBLIC_JOBLY_RECOVERY_CODE_ENABLED === "true" && <a href="/auth/recovery" className="text-center text-sm font-bold text-blue-700 underline">{ui.recoverCode}</a>}
            {message && <div role="status" aria-live="polite" className="rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-center text-[12px] font-semibold leading-5 text-blue-800">{message}</div>}
          </form>
        </AuthExperienceShell>
      )}
      {screen === "reset-sent" && (
        <AuthExperienceShell
          language={displayLanguage}
          eyebrow={ui.sent}
          title={translations[displayLanguage].sentTitle}
          description={translations[displayLanguage].sentText}
          footer={<p className="text-center text-[12px] text-[#8792A2]">{ui.spam}</p>}
        >
          <div className="flex flex-col items-center text-center">
            <div className="mb-5 grid h-20 w-20 place-items-center rounded-[26px] bg-[#FFF7D6] text-3xl" aria-hidden="true">✉️</div>
            <button type="button" onClick={() => { reset(); goTo("login"); }} className="flex h-[54px] w-full items-center justify-center rounded-2xl bg-[#FFD60A] text-[14px] font-extrabold text-[#0A1931] shadow-[0_10px_24px_rgba(255,214,10,0.2)]">{translations[displayLanguage].backLogin} →</button>
          </div>
        </AuthExperienceShell>
      )}

    </div>
  </main>;
}
