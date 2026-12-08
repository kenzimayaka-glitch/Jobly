/**
 * J’IA — canonical character/runtime contract.
 *
 * This is the single source of truth for the visual and interaction conventions
 * agreed for Jobly. UI components may adapt presentation, but must not silently
 * change the character identity or interaction rules.
 */

export const JIA_CHARACTER = {
  name: "J’IA",
  role: "Jobly transversal AI companion",
  archetype: "modern griotte / keeper of memory",
  agePresentation: "late 20s",
  visual: {
    alphaQuality: "ULTRA_ONLY",
    faceSource: "assets/jia/ultra/reference-manifest.json",
    faceInvariant: "Reference-locked mesh and skin; no replacement during wardrobe or hair changes",
    visualApprovalRequired: true,
    skin: "African",
    blazer: "blue",
    scarf: "amber-gold",
    glasses: "round gold",
    pin: "J’IA",
    style: "human, warm, contemporary, organic",
    prohibited: ["robotic appearance", "HR shield", "briefcase", "generic corporate mascot"],
  },
  motion: {
    rig: "V3",
    required: ["skeleton", "head", "eyes", "facial motion", "speech gestures", "idle", "upper-body pointing"],
    rule: "autonomous contextual semantic movement; never random relocation",
    autonomy: "observe → evaluate → decide → act",
  },
  presence: {
    draggable: true,
    defaultAnchor:"BOTTOM_RIGHT",
    contextualRelocation:"FADE_OUT_IN",
    rootBodyTravel:false,
    guideOnlyRegisteredControls:true,
    randomPositioning: false,
    compactByDefault: true,
    nonBlocking: true,
  },
  voice: {
    wakeWord: "J’IA",
    wakeWordRequired: true,
    textAndVoiceModesIndependent: true,
    supportedLanguages: ["fr", "en", "es"],
    notificationModeIndependent: true,
  },
  safety: {
    mayGuidePayments: true,
    mayExecutePayments: false,
    financialActionExecution: false,
  },
} as const;

export type JiaEcosystem = "TALENT" | "RECRUITER" | "PARTNER";

export const JIA_ECOSYSTEMS: readonly JiaEcosystem[] = [
  "TALENT",
  "RECRUITER",
  "PARTNER",
];
