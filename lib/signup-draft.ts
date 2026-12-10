// Short-lived, email-bound cross-tab handoff for OTP links. No password, OTP,
// photo or session token. Pending restoration requires the originating tab.
export const SIGNUP_DRAFT_KEY = "jobly-signup-draft";
const TAB_KEY = "jobly-signup-draft-id";
export const SIGNUP_DRAFT_TTL = 24 * 60 * 60 * 1000;
type SignupFields = {firstName:string;lastName:string;phone:string;country:string;email:string};
type SignupDraft = SignupFields & {id:string;createdAt:number};
const normalize = (email:string) => email.trim().toLowerCase();
export function parseSignupDraft(raw:string|null, match:{email?:string;id?:string}, now=Date.now()):SignupDraft|null {
  if (!raw || (!match.email && !match.id)) return null;
  try {
    const d = JSON.parse(raw) as SignupDraft;
    if (!d || typeof d.id!=="string" || !d.id || !Number.isFinite(d.createdAt) ||
      d.createdAt>now || now-d.createdAt>SIGNUP_DRAFT_TTL ||
      ![d.firstName,d.lastName,d.phone,d.country,d.email].every(v=>typeof v==="string") ||
      d.firstName.length>120 || d.lastName.length>120 || d.phone.length>20 || !/^[A-Z]{2}$/.test(d.country) ||
      !d.email || d.email.length>254 ||
      (match.email && normalize(d.email)!==normalize(match.email)) ||
      (match.id && d.id!==match.id)) return null;
    return d;
  } catch { return null; }
}
export function writeSignupDraft(fields:SignupFields) {
  try {
    const id=window.crypto.randomUUID();
    const d:SignupDraft={...fields,email:normalize(fields.email),id,createdAt:Date.now()};
    window.localStorage.setItem(SIGNUP_DRAFT_KEY,JSON.stringify(d));
    window.sessionStorage.setItem(TAB_KEY,id);
  } catch {}
}
export function readSignupDraft(email:string) {
  try { return parseSignupDraft(window.localStorage.getItem(SIGNUP_DRAFT_KEY),{email:normalize(email)}); } catch { return null; }
}
export function readPendingSignupDraft() {
  try { return parseSignupDraft(window.localStorage.getItem(SIGNUP_DRAFT_KEY),{id:window.sessionStorage.getItem(TAB_KEY)||undefined}); } catch { return null; }
}
export function clearSignupDraft(email:string) {
  try {
    const d=readSignupDraft(email);
    if (d) {
      window.localStorage.removeItem(SIGNUP_DRAFT_KEY);
      if(window.sessionStorage.getItem(TAB_KEY)===d.id)window.sessionStorage.removeItem(TAB_KEY);
    }
  } catch {}
}
