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
  floatingPresence:{defaultAnchor:"BOTTOM_RIGHT",manualDragOnly:false,manualDrag:true,contextualRelocation:true,relocationTransition:"FADE_OUT_IN",randomRelocation:false,pointingReadOnly:true,screenConstrained:true,aboveNavigation:true,allowOrbit:false,maxHeadYawDegrees:15,followPointerGaze:false},
  animationScope:{framing:"UPPER_BODY",facePriority:true,rootRotation:false,rootTranslation:false,walk:false,jump:false,turnAround:false,headPitchDegrees:8,headRollDegrees:6,arms:true,hands:true,continuousGestureTransitions:true},
} as const;
