export const JIA_APPEARANCE_INTERVAL_MS = 5 * 60 * 60 * 1000;
export const LEGACY_APPEARANCES = ["blue","white","yellow"] as const;
export type LegacyAppearance = typeof LEGACY_APPEARANCES[number];
function mix(value:number):number {
  let x=value>>>0;
  x=Math.imul(x^(x>>>16),0x45d9f3b);
  x=Math.imul(x^(x>>>16),0x45d9f3b);
  return (x^(x>>>16))>>>0;
}
// Each group contains all three complete, compatible legacy ensembles.
// First and last of adjacent groups cannot match. No per-user ID, tracking,
// reset at midnight, or new draw on reload. Full modular Ultra is gated separately.
export function legacyAppearanceAt(ms:number):LegacyAppearance {
  const slot=Math.max(0,Math.floor(ms/JIA_APPEARANCE_INTERVAL_MS));
  const group=Math.floor(slot/3), position=slot%3;
  const first=mix(group+173)%3, next=mix(group+174)%3;
  const choices=[0,1,2].filter(i=>i!==first && i!==next);
  const last=choices[mix(group+991)%choices.length];
  const middle=3-first-last;
  return LEGACY_APPEARANCES[[first,middle,last][position]];
}
export function msToNextAppearance(ms:number):number {
  return JIA_APPEARANCE_INTERVAL_MS-((ms%JIA_APPEARANCE_INTERVAL_MS+JIA_APPEARANCE_INTERVAL_MS)%JIA_APPEARANCE_INTERVAL_MS);
}
