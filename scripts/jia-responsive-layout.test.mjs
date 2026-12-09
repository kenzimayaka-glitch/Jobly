import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { getJiaExperienceDevice } from "../lib/jia/experience-engine.ts";

const root = process.cwd();
const surface = readFileSync(root + "/components/jia/JiaConversationSurface.tsx", "utf8");
const globalStyles = readFileSync(root + "/app/globals.css", "utf8");
const homePage = readFileSync(root + "/app/page.tsx", "utf8");
const blocks = readFileSync(root + "/components/jia/JiaWorkspaceBlocks.tsx", "utf8");

test("J’IA 360 classifies narrow phones, large phones, tablets and desktop at CSS breakpoints", () => {
  for (const width of [280, 320, 360, 375, 390, 414, 639]) {
    assert.equal(getJiaExperienceDevice(width), "mobile", `${width}px must use mobile density`);
  }
  for (const width of [640, 667, 768, 820, 912, 1023]) {
    assert.equal(getJiaExperienceDevice(width), "tablet", `${width}px must use tablet density`);
  }
  for (const width of [1024, 1280, 1366, 1920]) {
    assert.equal(getJiaExperienceDevice(width), "desktop", `${width}px must use desktop density`);
  }
  assert.equal(getJiaExperienceDevice(Number.NaN), "mobile");
});

test("conversation sizing follows the visible viewport and all device safe areas", () => {
  assert.match(surface, /window\.visualViewport/);
  assert.match(surface, /viewport\?\.height/);
  assert.match(surface, /viewport\?\.offsetTop/);
  assert.match(surface, /orientationchange/);
  assert.match(surface, /safe-area-inset-left/);
  assert.match(surface, /safe-area-inset-right/);
  assert.match(surface, /env\(safe-area-inset-top/);
  assert.match(surface, /env\(safe-area-inset-bottom/);
  assert.match(surface, /data-jia-viewport=\{device\}/);
  assert.match(surface, /sm:max-h-\[900px\]/);
  assert.doesNotMatch(surface, /calc\(100%-24px\)/);
});

test("all six presentation controls remain swipe-scrollable and touch friendly", () => {
  assert.match(surface, /aria-label=\{copy\.nav\}/);
  const localized=readFileSync(root+"/lib/i18n/jiaConversationCopy.ts","utf8");
  const packs=JSON.parse(localized.slice(localized.indexOf("export const JIA_CONVERSATION_COPY=")+"export const JIA_CONVERSATION_COPY=".length,localized.indexOf(" satisfies Record")));
  assert.equal(packs.fr.nav,"Présentation de la conversation");
  for(const l of ["fr","en","ar","pt","es","sw"])assert.ok(packs[l].nav.trim(),l);
  assert.match(surface, /overflow-x-auto/);
  assert.ok((surface.match(/min-h-11 shrink-0 items-center gap-1\.5 rounded-full/g) || []).length >= 2);
  assert.match(surface, /min-h-11 min-w-0 flex-1 resize-none/);
  assert.match(surface, /sm:resize-y/);
  assert.match(surface, /hidden text-\[9px\] font-bold sm:block/);
});

test("long workspace data cannot force the conversation wider than a phone viewport", () => {
  assert.match(surface, /min-w-0 max-w-full rounded-\[21px\]/);
  assert.match(surface, /\[overflow-wrap:anywhere\]/);
  assert.match(blocks, /max-w-\[42%\].*break-words/);
  assert.match(blocks, /flex flex-wrap items-start justify-between/);
  assert.match(blocks, /min-w-0 flex-1 break-words \[overflow-wrap:anywhere\]/);
  assert.match(blocks, /flex-col items-start justify-between gap-1 sm:flex-row/);
});

test("mobile choices, status badges and business cards preserve readable wrapping", () => {
  assert.match(blocks, /flex min-h-11 min-w-0 cursor-pointer items-start/);
  assert.match(blocks, /flex-1 break-words \[overflow-wrap:anywhere\]/);
  assert.match(blocks, /max-w-\[42%\] shrink-0 whitespace-normal break-words/);
  assert.match(blocks, /const primary = "inline-flex min-h-11/);
  assert.match(blocks, /const secondary = "inline-flex min-h-11/);
  assert.match(blocks, /min-h-11 min-w-0 cursor-pointer items-start/);
  assert.match(blocks, /flex flex-wrap items-start justify-between gap-2/);
});



test("unified public entry remains vertically scrollable on mobile, tablet and desktop web", () => {
  const rootRule = globalStyles.split(".jobly-entry-root {")[1]?.split("}")[0] || "";
  const shellRule = globalStyles.split(".jobly-entry.jobly-login-editorial {")[1]?.split("}")[0] || "";
  const layoutRule = globalStyles.split(".jobly-entry-layout {")[1]?.split("}")[0] || "";
  assert.match(homePage, /const isEntry = screen === "welcome" \|\| screen === "login"/);
  assert.match(homePage, /isEntry \? "jobly-entry-root"/);
  for (const rule of [rootRule, shellRule, layoutRule]) {
    assert.match(rule, /(?:^|\s)height:\s*auto;/);
    assert.match(rule, /max-height:\s*none;/);
    assert.match(rule, /overflow-y:\s*visible;/);
    assert.doesNotMatch(rule, /(?:^|\s)height:\s*100dvh;/);
    assert.doesNotMatch(rule, /overflow:\s*hidden;/);
  }
  assert.match(rootRule, /min-height:\s*100svh;/);
  assert.match(rootRule, /min-height:\s*100dvh;/);
  assert.match(rootRule, /overflow-x:\s*clip;/);
  assert.match(shellRule, /overflow-x:\s*clip;/);
  const photoRule = globalStyles.split(".jobly-entry-photo {")[1]?.split("}")[0] || "";
  const panelRule = globalStyles.split(".jobly-entry-panel {")[1]?.split("}")[0] || "";
  assert.ok(photoRule.includes("object-fit:cover;"));
  assert.ok(photoRule.includes("object-position:center center;"));
  assert.ok(panelRule.includes("border-radius:0;"));
  assert.ok(panelRule.includes("backdrop-filter:none;"));
  assert.ok(photoRule.includes("filter:none;"));
  assert.ok(photoRule.includes("opacity:1;"));
  assert.doesNotMatch(globalStyles, /\.jobly-entry-photo-shade\s*\{/);
  assert.ok(shellRule.includes("--entry-panel:rgba(255,255,255,.20);"));
  assert.ok(globalStyles.includes("--entry-panel:rgba(17,31,52,.20);"));
  assert.match(globalStyles, /html:has\(\.jobly-entry-root\)\s*\{/);
  assert.match(globalStyles, /\.jobly-entry-site-footer\{direction:ltr;display:grid;/);
  assert.ok(panelRule.includes("width:min(100%,390px);"));
  assert.ok(panelRule.includes("max-width:390px;"));
  assert.match(globalStyles, /\.jobly-entry-benefits\{display:grid;grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
  assert.match(homePage, /entryHeading=\{/);
  assert.match(homePage, /entryMessages=\{/);
  assert.match(homePage, /HOME_HEADLINE_PERIOD_MS = 6000/);
  assert.match(globalStyles, /\.jobly-entry-floating-messages\{grid-column:1;grid-row:2;/);
  assert.match(globalStyles, /transition:opacity 1200ms cubic-bezier\(\.45,0,\.55,1\)/);
  assert.match(homePage, /<Icon className=\{`jobly-entry-benefit-icon/);
  assert.ok(layoutRule.includes("justify-items:center;"));
});

test("J’IA dialog contains keyboard focus, restores the opener and blocks empty or busy submits", () => {
  assert.match(surface, /ref=\{dialogRef\}/);
  assert.match(surface, /tabIndex=\{-1\}/);
  assert.match(surface, /previousFocus\?\.isConnected/);
  assert.match(surface, /previousFocus\.focus/);
  assert.match(surface, /event\.key !== "Tab"/);
  assert.match(surface, /current === first/);
  assert.match(surface, /current === last/);
  assert.match(surface, /aria-label=\{copy\.message\}/);
  assert.equal((surface.match(/if \(!busy && inputValue\.trim\(\)\) onSubmit\(\);/g) || []).length, 2);
  assert.match(surface, /!event\.nativeEvent\.isComposing/);
});
test("J’IA offer and application cards expose all static labels in six display languages", () => {
  const start = blocks.indexOf("const WORKSPACE_LIST_COPY=") + "const WORKSPACE_LIST_COPY=".length;
  const packs = JSON.parse(blocks.slice(start, blocks.indexOf(" as const;", start)));
  const keys = Object.keys(packs.fr).sort();
  assert.equal(keys.length, 22);
  for (const language of ["fr","en","ar","pt","es","sw"]) {
    assert.deepEqual(Object.keys(packs[language]).sort(), keys);
    for (const key of keys) assert.ok(packs[language][key].trim(), language + ":" + key);
  }
  const rendered = blocks.slice(blocks.indexOf("function OffersBlock"), blocks.indexOf("function cvDateRange"));
  for (const key of keys) assert.ok(rendered.includes("copy." + key), key);
  assert.doesNotMatch(rendered, /toLocale(?:Date)?String\("fr-FR"\)/);
  assert.match(rendered, /offer\.applicationReady/);
  assert.match(rendered, /onPrepareApplication\(offer\)/);
});

test("J’IA profile, assessments, consent and business cards use six complete display packs", () => {
  const start = blocks.indexOf("const WORKSPACE_DETAIL_COPY=") + "const WORKSPACE_DETAIL_COPY=".length;
  const packs = JSON.parse(blocks.slice(start, blocks.indexOf(" as const;", start)));
  const keys = Object.keys(packs.fr).sort();
  assert.equal(keys.length, 58);
  for (const language of ["fr","en","ar","pt","es","sw"]) {
    assert.deepEqual(Object.keys(packs[language]).sort(), keys);
    for (const key of keys) assert.ok(packs[language][key].trim(), language + ":" + key);
  }
  const rendered = blocks.slice(blocks.indexOf("function cvDateRange"));
  for (const key of keys) assert.ok(rendered.includes("copy." + key), key);
  assert.match(rendered, /window\.confirm\(/);
  assert.match(rendered, /copy\.irreversible/);
  assert.match(rendered, /if \(!confirmed\) return;/);
  assert.match(rendered, /await onSubmitApplication/);
  assert.doesNotMatch(rendered, /toLocaleString\("fr-FR"\)/);
});
