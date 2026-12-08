/** Android Alpha: do not mount a legacy or approximate face while the Ultra asset is unqualified. */
export const JIA_ULTRA_POLICY = {
  target:"ULTRA",
  scope:"ANDROID_ALPHA",
  face:"REFERENCE_LOCKED",
  release:"BLOCKED_PENDING_RECONSTRUCTION_AND_REVIEW",
  allowLegacyAvatar:false,
  allowProceduralFallback:false,
  allowVideoSubstitute:false,
  allowFaceReplacementOnAppearanceChange:false,
  conversationIndependent:true,
} as const;
