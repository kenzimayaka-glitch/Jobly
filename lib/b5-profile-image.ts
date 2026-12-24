import sharp from "sharp";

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
    const image = sharp(input, { limitInputPixels: 16_000_000, failOn: "warning" });
    const meta = await image.metadata();
    if (meta.format !== format || (meta.pages ?? 1) !== 1 || !meta.width || !meta.height || meta.width * meta.height > 16_000_000) {
      throw new ProfileImageError(400, "Image invalide ou format non conforme.");
    }
    // Re-encode pixels only; Sharp strips EXIF, GPS and other metadata by default.
    const pixels = image.rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true });
    const bytes = await (format === "jpeg" ? pixels.jpeg({ quality: 85 }) : format === "webp" ? pixels.webp({ quality: 85 }) : pixels.png({ compressionLevel: 9 })).toBuffer();
    if (bytes.length > LIMIT) throw new ProfileImageError(413, "Image normalisée trop volumineuse.");
    return { bytes, mime: mime as Mime, extension: format === "jpeg" ? "jpg" : format };
  } catch (error) {
    if (error instanceof ProfileImageError) throw error;
    throw new ProfileImageError(400, "Image corrompue ou non prise en charge.");
  }
}
