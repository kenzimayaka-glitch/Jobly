import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { normalizeProfileImage, ProfileImageError } from "../lib/b5-profile-image.ts";
const rgba = { create: { width: 64, height: 64, channels: 4, background: { r: 20, g: 40, b: 60, alpha: 0.4 } } };
test("JPEG is decoded, normalized, stripped of EXIF and filename-independent", async () => {
  const input = await sharp({ create: { width: 2000, height: 1000, channels: 3, background: "red" } }).jpeg().withMetadata({ orientation: 1 }).toBuffer();
  assert.ok((await sharp(input).metadata()).exif);
  const out = await normalizeProfileImage(input, "image/jpeg", "profile");
  const meta = await sharp(out.bytes).metadata();
  assert.equal(out.extension, "jpg"); assert.equal(meta.format, "jpeg"); assert.equal(meta.width, 1600); assert.equal(meta.height, 800); assert.equal(meta.exif, undefined);
});
test("PNG Hero retains alpha, WebP remains WebP", async () => {
  const png = await sharp(rgba).png().toBuffer();
  const hero = await normalizeProfileImage(png, "image/png", "hero");
  assert.equal(hero.extension, "png"); assert.equal((await sharp(hero.bytes).metadata()).hasAlpha, true);
  const webp = await sharp(rgba).webp().toBuffer();
  const out = await normalizeProfileImage(webp, "image/webp", "profile");
  assert.equal(out.extension, "webp"); assert.equal((await sharp(out.bytes).metadata()).format, "webp");
});
test("SVG, masquerading MIME, corrupt payload and non-PNG Hero denied", async () => {
  const png = await sharp(rgba).png().toBuffer();
  for (const [bytes,mime,kind] of [[Buffer.from("<svg/>"),"image/svg+xml","profile"],[png,"image/jpeg","profile"],[Buffer.from("not an image"),"image/png","profile"],[png,"image/png","profile"].map((v,i)=>i===0?Buffer.alloc(0):v),[png,"image/jpeg","hero"]]) {
    await assert.rejects(normalizeProfileImage(bytes,mime,kind), e=>e instanceof ProfileImageError && e.status===400);
  }
});
test("input size and decoded pixel budget are enforced", async () => {
  await assert.rejects(normalizeProfileImage(Buffer.alloc(5*1024*1024+1),"image/jpeg","profile"), e=>e instanceof ProfileImageError && e.status===413);
  const big = await sharp({create:{width:4100,height:4100,channels:3,background:"black"}}).png().toBuffer();
  await assert.rejects(normalizeProfileImage(big,"image/png","profile"), e=>e instanceof ProfileImageError && e.status===400);
});
