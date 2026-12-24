import {joblyImage} from "./jobly-image-codec.ts";

const LIMIT = 5 * 1024 * 1024;
const TYPES = { "image/jpeg": "jpeg", "image/png": "png", "image/webp": "webp" } as const;
type Mime = keyof typeof TYPES;

export class ProfileImageError extends Error {
  readonly status: 400 | 413;
  constructor(status: 400 | 413, message: string) { super(message); this.status = status; }
}

export async function normalizeProfileImage(input: Uint8Array, mime: string, kind: "profile" | "hero") {
  if (!Object.hasOwn(TYPES, mime) || (kind === "hero" && mime !== "image/png")) {
    throw new ProfileImageError(400, "Formats autorisés : JPEG, PNG et WebP ; PNG uniquement pour le Hero.");
  }
  if (!input.length) throw new ProfileImageError(400, "Image vide.");
  if (input.length > (kind === "hero" ? 10 * 1024 * 1024 : LIMIT)) throw new ProfileImageError(413, "Image trop volumineuse.");
  const format = TYPES[mime as Mime];
  try {
    const bytes = await joblyImage(input,mime);
    if (bytes.length > LIMIT) throw new ProfileImageError(413, "Image normalisée trop volumineuse.");
    return { bytes, mime: mime as Mime, extension: format === "jpeg" ? "jpg" : format };
  } catch (error) {
    if (error instanceof ProfileImageError) throw error;
    throw new ProfileImageError(400, "Image corrompue ou non prise en charge.");
  }
}
