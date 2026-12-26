// GitHub Actions, after the owner has deployed the server. Only anonymous GETs
// to the production alias. Never log a response, follow a redirect or send tokens.
import assert from "node:assert/strict";
import { appendFileSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { isDeepStrictEqual } from "node:util";

const origin = "https://jobly-c0651.vercel.app";
const android = "apps/android/app/src/";
const kotlin = android + "main/java/com/jobly/android/";
const read = path => readFileSync(path, "utf8");
const dummy = "00000000-0000-4000-8000-000000000000";
const callback = "/api/talent/gmail/callback";

async function get(path, status) {
  const url = new URL(path, origin);
  assert.equal(url.origin, origin);
  const response = await fetch(url, {
    method: "GET", credentials: "omit", redirect: "manual",
    cache: "no-store", signal: AbortSignal.timeout(20_000)
  });
  if (response.status !== status) {
    await response.body?.cancel();
    assert.equal(response.status, status);
  }
  return response;
}

async function exactJson(response, expected) {
  assert.ok(/^application\/json\b/i.test(response.headers.get("content-type")), "Type JSON attendu");
  const body = await response.json().catch(() => null);
  assert.ok(isDeepStrictEqual(body, expected), "Réponse JSON différente du contrat attendu");
}

function privateResponse(response, noReferrer) {
  const cache = response.headers.get("cache-control") ?? "";
  assert.ok(/\bno-store\b/i.test(cache) && /\bprivate\b/i.test(cache), "Cache privé sans stockage requis");
  if (noReferrer) assert.ok(response.headers.get("referrer-policy") === "no-referrer", "Referrer-Policy incorrecte");
}

const session = { message: "Session requise." };
const protectedReads = [
  ["payments/sms/config", { ...session, error: "UNAUTHENTICATED" }],
  ["payments/sms/devices", { ...session, error: "UNAUTHENTICATED" }],
  ["payments/sms/devices?localIds=" + dummy, { ...session, error: "UNAUTHENTICATED" }],
  ["events/" + dummy + "/registration", { error: "SESSION" }, "private"],
  ["opportunities"],
  ["mobility/partner/evidence", session, "private"],
  ["mobility/partner/housing?nativePage=1"],
  ["mobility/partner/services?nativePage=1"],
  ["mobility/recruiter/agreement"],
  ["recruiter/talents?nativePage=1", session, "no-referrer"],
  ["recruiter/talents/profile?userId=" + dummy, session, "no-referrer"],
  ["admin/accounts?nativePage=1"],
  ["recruitment360/applications"],
  ["recruitment360/decisions?applicationId=" + dummy],
  ["applications"],
  ["applications/" + dummy + "/submit"],
  ["subscription", { ...session, error: "UNAUTHENTICATED" }],
  ["talent/gmail/connect", session, "no-referrer"],
  ["talent/gmail/status"],
  ["recruiter/gmail/status"],
  ["jia/health", { ok: false, ...session }],
  ...["TALENT", "RECRUITER", "PARTNER", "ADMIN"].map(role => ["jia/conversations?ecosystem=" + role])
];

for (const [route, expected = session, policy] of protectedReads) {
  test("GET 401 sans session · " + route, async () => {
    const response = await get("/api/" + route, 401);
    await exactJson(response, expected);
    if (policy) privateResponse(response, policy === "no-referrer");
  });
}

test("Association du domaine et chemin Android du retour Gmail", async () => {
  const path = "/.well-known/assetlinks.json";
  const links = JSON.parse(read("public" + path));
  assert.ok(links.some(link =>
    link.target?.namespace === "android_app" && link.target.package_name === "com.jobly.android" &&
    link.target.sha256_cert_fingerprints?.length && link.relation.includes("delegate_permission/common.handle_all_urls")
  ), "Association Android absente");
  await exactJson(await get(path, 200), links);
  const manifest = read(android + "nativeRc/AndroidManifest.xml");
  assert.ok(/<intent-filter android:autoVerify="true">[^]*?android:path="\/jobs"/.test(manifest));
  assert.ok(read("apps/android/app/build.gradle.kts").includes('.orElse("' + origin + '")'));
  assert.ok(read(kotlin + "DeskGmailConsent.kt").includes('BuildConfig.JOBLY_BASE_URL+"' + callback + '"'));
});

for (const [error, reason] of [["access_denied", "access_denied"], ["temporarily_unavailable", "oauth_failed"]]) {
  test("Retour Gmail sans échange de code · " + reason, async () => {
    const response = await get(callback + "?error=" + error, 307);
    await response.body?.cancel();
    privateResponse(response, true);
    const query = "gmail=error&reason=" + reason;
    assert.ok(response.headers.get("location") === origin + "/jobs?" + query, "Retour mobile Gmail inattendu");
    assert.ok(read(kotlin + "NativeEntry.kt").includes('"' + query + '"'), "Retour absent du routeur Android");
  });
}

test("Retour Gmail sans code ni état · 400", async () => {
  await exactJson(await get(callback, 400), { message: "Réponse OAuth Gmail incomplète." });
});

// Check the article's visible text, not a date in metadata or a Next.js payload.
function articleText(html) {
  const article = html.replace(/<script\b[^>]*>[^]*?<\/script>/gi, "")
    .match(/<article\b[^>]*>([^]*?)<\/article>/i)?.[1];
  assert.ok(article, "Article légal absent");
  const sections = [...article.matchAll(/<(h1|h2|p)\b[^>]*>([^]*?)<\/\1>/gi)];
  assert.ok(sections.filter(m => m[1] === "h2").length >= 9, "Sections légales manquantes");
  return sections.map(([, , text]) => normalize(text.replace(/<[^>]*>/g, "")
    .replace(/&(?:apos|#39|#x27);/gi, "'").replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")));
}

function normalize(s) {
  return s.normalize("NFC").replace(/\s+/g, " ").trim();
}

function nativeText(path) {
  const source = read(kotlin + "NativePublicPages.kt");
  const marker = '"' + path + '" to NativePublicDocument(';
  const copies = source.split(marker).slice(1);
  assert.equal(copies.length, 2, "Versions françaises et anglaises attendues");
  return copies.map(copy => {
    const block = copy.split(/\n\s*"\/[^"]+" to NativePublicDocument\(/)[0];
    return Array.from(block.matchAll(/"(?:[^"\\]|\\.)*"/g), m => normalize(JSON.parse(m[0])));
  });
}

for (const path of ["/legal/privacy", "/legal/terms"]) {
  test("Concordance du texte Web publié et des sources Android FR · " + path, async () => {
    const response = await get(path, 200);
    assert.ok(/^text\/html\b/i.test(response.headers.get("content-type")));
    const deployed = articleText(await response.text());
    const source = articleText(read("app" + path + "/page.tsx"));
    const [fr, en] = nativeText(path);
    const unfinished = /doivent être ajoutées|seront précisées|seront documentées|doit être relu|must be added|will be specified|review it and complete/i;
    const pending = [["Web", deployed], ["Android FR", fr], ["Android EN", en]]
      .filter(([, lines]) => lines.some(line => unfinished.test(line))).map(([label]) => label);
    const item = path + (pending.length
      ? " · mentions à compléter sur " + pending.join(", ")
      : " · aucune formule d’attente connue détectée, validation juridique non établie");
    if (pending.length) console.log("::warning::" + item);
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, "- " + item + "\n");
    assert.ok(isDeepStrictEqual(deployed, source), "La publication ne correspond pas au texte Web du dépôt");
    assert.ok(isDeepStrictEqual(deployed, fr), "Le texte Android FR diffère de la publication");
    assert.equal(en.length, fr.length, "Nombre de rubriques Android EN différent");
  });
}
