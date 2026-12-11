/** Alpha information architecture. UX only: never an authorization source. */
export type AlphaRole = "talent" | "recruiter" | "partner" | "mobility" | "institution" | "admin";
export type AlphaItem = {icon:string;label:string;en:string;href:string};
export const ALPHA_TABS: Record<AlphaRole,AlphaItem[]> = {
  "talent": [
    {
      "icon": "home",
      "label": "Accueil",
      "en": "Home",
      "href": "/dashboard"
    },
    {
      "icon": "briefcase",
      "label": "Emplois",
      "en": "Jobs",
      "href": "/jobs"
    },
    {
      "icon": "sparkle",
      "label": "J’IA",
      "en": "J’IA",
      "href": "/ai/companion"
    },
    {
      "icon": "check",
      "label": "Candidatures",
      "en": "Applications",
      "href": "/candidatures"
    },
    {
      "icon": "user",
      "label": "Carrière",
      "en": "Career",
      "href": "/career-os"
    }
  ],
  "recruiter": [
    {
      "icon": "home",
      "label": "Accueil",
      "en": "Home",
      "href": "/recruiter"
    },
    {
      "icon": "briefcase",
      "label": "Offres",
      "en": "Jobs",
      "href": "/recruiter/jobs"
    },
    {
      "icon": "people",
      "label": "Talents",
      "en": "Talent",
      "href": "/recruiter/talents"
    },
    {
      "icon": "check",
      "label": "Candidatures",
      "en": "Applications",
      "href": "/recruiter/candidatures"
    },
    {
      "icon": "ats",
      "label": "ATS",
      "en": "ATS",
      "href": "/recruiter/ats"
    }
  ],
  "partner": [
    {
      "icon": "home",
      "label": "Accueil",
      "en": "Home",
      "href": "/partner"
    },
    {
      "icon": "link",
      "label": "Parrainage",
      "en": "Referrals",
      "href": "/partner/referral"
    },
    {
      "icon": "card",
      "label": "Paiements",
      "en": "Payments",
      "href": "/partner/payment"
    }
  ],
  "mobility": [
    {
      "icon": "home",
      "label": "Accueil",
      "en": "Home",
      "href": "/bons-plans/mobility/partner/dashboard"
    },
    {
      "icon": "check",
      "label": "Demandes",
      "en": "Requests",
      "href": "/bons-plans/mobility/partner/demandes"
    },
    {
      "icon": "ats",
      "label": "Dossiers",
      "en": "Cases",
      "href": "/bons-plans/mobility/partner/dossiers"
    },
    {
      "icon": "card",
      "label": "Financements",
      "en": "Funding",
      "href": "/bons-plans/mobility/partner/financements"
    }
  ],
  "institution": [
    {
      "icon": "home",
      "label": "Accueil",
      "en": "Home",
      "href": "/institution"
    },
    {
      "icon": "orbit",
      "label": "Mobilité",
      "en": "Mobility",
      "href": "/institution/mobility"
    }
  ],
  "admin": [
    {
      "icon": "home",
      "label": "Accueil",
      "en": "Home",
      "href": "/admin"
    },
    {
      "icon": "people",
      "label": "Comptes",
      "en": "Accounts",
      "href": "/admin/accounts"
    },
    {
      "icon": "ats",
      "label": "Opérations",
      "en": "Operations",
      "href": "/admin/workspaces"
    },
    {
      "icon": "card",
      "label": "Finances",
      "en": "Finance",
      "href": "/admin/finance"
    },
    {
      "icon": "chart",
      "label": "Pilotage",
      "en": "Analytics",
      "href": "/admin/analytics"
    }
  ]
};
export const ALPHA_DRAWER: Record<AlphaRole,AlphaItem[]> = {
  "talent": [
    {
      "icon": "gift",
      "label": "Bons plans",
      "en": "Good deals",
      "href": "/bons-plans"
    },
    {
      "icon": "people",
      "label": "Communauté",
      "en": "Community",
      "href": "/communities"
    },
    {
      "icon": "ats",
      "label": "Campus",
      "en": "Campus",
      "href": "/campus"
    },
    {
      "icon": "check",
      "label": "Événements",
      "en": "Events",
      "href": "/events"
    },
    {
      "icon": "chart",
      "label": "Marché de l’emploi",
      "en": "Labour market",
      "href": "/market-intelligence"
    },
    {
      "icon": "card",
      "label": "Mon abonnement",
      "en": "Subscription",
      "href": "/abonnement"
    },
    {
      "icon": "check",
      "label": "Notifications",
      "en": "Notifications",
      "href": "/notifications"
    },
    {
      "icon": "link",
      "label": "Aide et assistance",
      "en": "Help and support",
      "href": "/support"
    },
    {
      "icon": "ats",
      "label": "Hors connexion",
      "en": "Offline",
      "href": "/offline"
    }
  ],
  "recruiter": [
    {"icon":"card","label":"Mon abonnement","en":"Subscription","href":"/abonnement?productType=RECRUITER"},
    {"icon":"ats","label":"Hors connexion","en":"Offline","href":"/offline"},
    {
      "icon": "orbit",
      "label": "Mobilité",
      "en": "Mobility",
      "href": "/recruiter/mobility"
    },
    {
      "icon": "user",
      "label": "Profil entreprise",
      "en": "Company profile",
      "href": "/recruiter/profile"
    },
    {
      "icon": "check",
      "label": "Notifications",
      "en": "Notifications",
      "href": "/notifications"
    },
    {
      "icon": "link",
      "label": "Aide et assistance",
      "en": "Help and support",
      "href": "/support"
    }
  ],
  "partner": [
    {
      "icon": "user",
      "label": "Profil partenaire",
      "en": "Partner profile",
      "href": "/partner/profile"
    },
    {
      "icon": "check",
      "label": "Notifications",
      "en": "Notifications",
      "href": "/notifications"
    },
    {
      "icon": "link",
      "label": "Aide et assistance",
      "en": "Help and support",
      "href": "/support"
    }
  ],
  "mobility": [
    {
      "icon": "home",
      "label": "Logements",
      "en": "Housing",
      "href": "/bons-plans/mobility/partner/logements"
    },
    {
      "icon": "orbit",
      "label": "Trajets",
      "en": "Trips",
      "href": "/bons-plans/mobility/partner/trajets"
    },
    {
      "icon": "check",
      "label": "Validations",
      "en": "Approvals",
      "href": "/bons-plans/mobility/partner/validations"
    },
    {
      "icon": "chart",
      "label": "Rapports",
      "en": "Reports",
      "href": "/bons-plans/mobility/partner/rapports"
    }
  ],
  "institution": [],
  "admin": [
    {
      "icon": "people",
      "label": "Communauté",
      "en": "Community",
      "href": "/admin/community"
    },
    {
      "icon": "link",
      "label": "Support",
      "en": "Support",
      "href": "/admin/support"
    },
    {
      "icon": "sparkle",
      "label": "J’IA",
      "en": "J’IA",
      "href": "/admin/jia"
    }
  ]
};
export const ALPHA_ACCOUNT: Record<AlphaRole,AlphaItem[]> = {
  "talent": [
    {
      "icon": "user",
      "label": "Mon compte",
      "en": "My account",
      "href": "/talent/settings"
    },
    {
      "icon": "card",
      "label": "JOBLY ID",
      "en": "JOBLY ID",
      "href": "/jobly-id"
    },
    {
      "icon": "ats",
      "label": "Sécurité et sauvegarde",
      "en": "Security and backup",
      "href": "/settings"
    },
    {
      "icon": "orbit",
      "label": "Changer d’espace",
      "en": "Switch workspace",
      "href": "/ecosystem?mode=switcher"
    }
  ],
  "recruiter": [
    {
      "icon": "user",
      "label": "Mon compte",
      "en": "My account",
      "href": "/recruiter/settings"
    },
    {
      "icon": "ats",
      "label": "Sécurité et sauvegarde",
      "en": "Security and backup",
      "href": "/settings"
    },
    {
      "icon": "orbit",
      "label": "Changer d’espace",
      "en": "Switch workspace",
      "href": "/ecosystem?mode=switcher"
    }
  ],
  "partner": [
    {
      "icon": "user",
      "label": "Mon compte",
      "en": "My account",
      "href": "/partner/settings"
    },
    {
      "icon": "check",
      "label": "Vérification KYC",
      "en": "KYC verification",
      "href": "/partner/kyc"
    },
    {
      "icon": "ats",
      "label": "Sécurité et sauvegarde",
      "en": "Security and backup",
      "href": "/settings"
    },
    {
      "icon": "orbit",
      "label": "Changer d’espace",
      "en": "Switch workspace",
      "href": "/ecosystem?mode=switcher"
    }
  ],
  "mobility": [],
  "institution": [],
  "admin": []
};
const CHILDREN: Partial<Record<AlphaRole,Record<string,string>>> = {
  "admin": {
    "/admin/accounts/[id]": "/admin/accounts",
    "/admin/events/payments": "/admin/finance",
    "/admin/jobs/reprocess": "/admin/workspaces",
    "/admin/mobility": "/admin/workspaces",
    "/admin/partners/create": "/admin/accounts",
    "/admin/payments/sms": "/admin/finance",
    "/admin/promo-codes": "/admin/finance",
    "/admin/workspaces/[code]": "/admin/workspaces"
  },
  "talent": {
    "/communities/[id]": "/communities",
    "/events/payment/[paymentId]": "/events",
    "/events/[id]": "/events",
    "/events/create": "/events",
    "/bons-plans/mobility": "/bons-plans",
    "/bons-plans/mobility/talent/request": "/bons-plans",
    "/bons-plans/mobility/talent/status": "/bons-plans",
    "/bons-plans/mobility/talent/programs": "/bons-plans",
    "/bons-plans/mobility/talent/pass": "/bons-plans",
    "/ai/application": "/ai/companion",
    "/ai/interview": "/ai/companion",
    "/ai/learning": "/ai/companion",
    "/applications/review/[id]": "/candidatures",
    "/candidatures/gmail": "/candidatures",
    "/career-brain": "/career-os",
    "/career-gap": "/career-os",
    "/career-gps": "/career-os",
    "/career-journey": "/career-os",
    "/career/recruitment360/[applicationId]": "/candidatures",
    "/career/recruitment360/[applicationId]/review": "/candidatures",
    "/cv": "/career-os",
    "/jia/android-assist": "/ai/companion",
    "/jobs/[id]": "/jobs",
    "/opportunities": "/jobs",
    "/opportunity-radar": "/jobs",
    "/readiness": "/career-os",
    "/talent/cvs/original": "/career-os",
    "/talent/cvs": "/career-os",
    "/talent/profile": "/career-os"
  },
  "recruiter": {
    "/recruiter/applications360": "/recruiter/candidatures",
    "/recruiter/jobs/[id]": "/recruiter/jobs",
    "/recruiter/jobs/new": "/recruiter/jobs",
    "/recruiter/listings": "/recruiter/jobs",
    "/recruiter/talents/profile": "/recruiter/talents"
  }
};
export function alphaLabel(item:AlphaItem, lang:string){return lang==="en"?item.en:item.label;}
export function alphaPath(href:string){return href.split(/[?#]/)[0].replace(/\/$/,"")||"/";}
function match(pattern:string,path:string){const a=pattern.split("/"),b=path.split("/");return a.length===b.length&&a.every((part,i)=>part.startsWith("[")&&part.endsWith("]")?!!b[i]:part===b[i]);}
export function alphaActive(role:AlphaRole,href:string):string|null{const path=alphaPath(href);const exact=ALPHA_TABS[role].find(t=>alphaPath(t.href)===path);if(exact)return exact.href;const child=Object.entries(CHILDREN[role]??{}).find(([pattern])=>match(pattern,path));return child?.[1]??null;}
export const JIA_OPEN_EVENT="jobly:jia-open-conversation";

export type AlphaNativeRole=AlphaRole|"mobility-onboarding"|`mobility-${"FINANCE"|"HOUSING"|"TRANSPORT"}`;
export const ALPHA_MOBILITY_NATIVE={
  "mobility-FINANCE": [
    {
      "href": "/bons-plans/mobility/partner/dashboard",
      "label": "Accueil",
      "en": "Home"
    },
    {
      "href": "/bons-plans/mobility/partner/dossiers",
      "label": "Dossiers",
      "en": "Cases"
    },
    {
      "href": "/bons-plans/mobility/partner/financements",
      "label": "Financements",
      "en": "Funding"
    },
    {
      "href": "/bons-plans/mobility/partner/rapports",
      "label": "Rapports",
      "en": "Reports"
    }
  ],
  "mobility-HOUSING": [
    {
      "href": "/bons-plans/mobility/partner/dashboard",
      "label": "Accueil",
      "en": "Home"
    },
    {
      "href": "/bons-plans/mobility/partner/demandes",
      "label": "Demandes",
      "en": "Requests"
    },
    {
      "href": "/bons-plans/mobility/partner/logements",
      "label": "Logements",
      "en": "Housing"
    },
    {
      "href": "/bons-plans/mobility/partner/rapports",
      "label": "Rapports",
      "en": "Reports"
    }
  ],
  "mobility-TRANSPORT": [
    {
      "href": "/bons-plans/mobility/partner/dashboard",
      "label": "Accueil",
      "en": "Home"
    },
    {
      "href": "/bons-plans/mobility/partner/trajets",
      "label": "Trajets",
      "en": "Trips"
    },
    {
      "href": "/bons-plans/mobility/partner/validations",
      "label": "Validations",
      "en": "Approvals"
    },
    {
      "href": "/bons-plans/mobility/partner/rapports",
      "label": "Rapports",
      "en": "Reports"
    }
  ]
};
// Keep root and drawer presentation in sync without granting roles or broadening query rules.
export const ALPHA_NATIVE_SECONDARY:Partial<Record<AlphaRole,AlphaItem[]>>=Object.fromEntries(
  (["talent","recruiter","partner","admin","institution"] as const).map(role=>[role,[...ALPHA_DRAWER[role],...ALPHA_ACCOUNT[role]].filter(item=>!item.href.includes("?"))])
);
export function alphaPrimary(role:AlphaRole):AlphaItem[]{
  const overflow=role==="talent"?"/ai/companion":role==="recruiter"?"/recruiter/ats":role==="admin"?"/admin/analytics":null;
  return ALPHA_TABS[role].filter(item=>item.href!==overflow).slice(0,4);
}
export function alphaNativeActive(role:AlphaNativeRole,route:string):string|null{
  if(role==="mobility-onboarding")return route==="/bons-plans/mobility/partner/dashboard"?route:null;
  if(role==="mobility-FINANCE"||role==="mobility-HOUSING"||role==="mobility-TRANSPORT")return ALPHA_MOBILITY_NATIVE[role].find(t=>t.href===alphaPath(route))?.href??null;
  if(role==="partner"&&alphaPath(route)==="/partner/onboarding")return "/partner/kyc";
  return alphaActive(role,route)??ALPHA_NATIVE_SECONDARY[role]?.find(item=>item.href===alphaPath(route))?.href??null;
}
