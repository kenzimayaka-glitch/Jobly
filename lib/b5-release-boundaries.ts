// Existing Event media contract: stable application URL, never a public bucket URL.
const PATH_RE = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(?:jpg|jpeg|png|webp|gif|mp4|pdf)$/i;
export function eventMediaPath(value: unknown): string | null {
  if (typeof value !== "string" || !value.startsWith("/api/events/media?path=")) return null;
  try {
    const path = decodeURIComponent(value.slice("/api/events/media?path=".length));
    return PATH_RE.test(path) && value === eventMediaUrl(path) ? path : null;
  } catch { return null; }
}
export function eventMediaUrl(path: string) { return "/api/events/media?path=" + encodeURIComponent(path); }
export function ownsEventMedia(path: string, authId: string) { return PATH_RE.test(path) && path.split("/")[0] === authId; }
export function eventMediaTtl(end: string, now: number) { return Math.min(60, Math.floor((Date.parse(end)-now)/1000)); }
export function gmailApplicationOwnerAllowed(input:{sourceType:unknown;sourceRecruiterUserId:unknown;jobOwnerId:unknown;hasRecruiterJob:boolean},userId:string) {
  if (!userId || input.sourceType !== "GMAIL") return false;
  if (input.hasRecruiterJob && input.jobOwnerId !== userId) return false;
  if (input.sourceRecruiterUserId != null) return input.sourceRecruiterUserId === userId;
  // Historical assigned rows have an authoritative job owner; unassigned do not.
  return input.hasRecruiterJob && input.jobOwnerId === userId;
}
