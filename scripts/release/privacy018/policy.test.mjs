// Local-only check of the public policy and Android copies before deployment.
// Runtime expiry and accessibility checks live in JoblyRetentionTest.kt.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";
const kotlin = "apps/android/app/src/main/java/com/jobly/android/";
const read = path => readFileSync(path, "utf8");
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


const [fr,en]=nativeText("/legal/privacy");
test("J-075 · Web and Android FR have the same nine sections",()=>{
  assert.deepEqual(articleText(read("app/legal/privacy/page.tsx")),fr);
  assert.equal(fr.length,21);
  assert.equal(en.length,fr.length);
  for(const lang of [fr,en]){
    for(let i=0;i<9;i++)assert.ok(lang[2+i*2].startsWith((i+1)+". "));
  }
});
test("J-075 · local expiry is distinct from server retention",()=>{
  assert.match(fr[1],/28 décembre 2026/);assert.match(en[1],/28 December 2026/);
  assert.match(fr[13],/sept jours/);assert.match(en[13],/seven days/);
  assert.match(fr[13],/ne s’applique pas aux données conservées sur les serveurs/);
  assert.match(en[13],/does not apply to data stored on servers/);
  assert.match(read(kotlin+"DeskOffline.kt"),/WINDOW_MS=604800000L/);
  // Missing controller information must stay visible as an external decision.
  const open=fr[19].includes("doivent être ajoutées")||en[19].includes("must be added");
  if(open) console.log("::warning::J-075 requires controller details and a server retention schedule before commercial service");
});
test("J-076 · agreed terms kept separate",()=>{
  const terms=nativeText("/legal/terms");
  assert.deepEqual(articleText(read("app/legal/terms/page.tsx")),terms[0]);
  assert.match(terms[0][1],/11 septembre 2026/);
  assert.match(terms[1][1],/11 September 2026/);
});
