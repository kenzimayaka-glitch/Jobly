import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const expectedProjectRef = "ofqqrryamslxoqkklraw";
const baseURL = process.env.E2E_BASE_URL || "http://127.0.0.1:3000";
const supabaseURL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const runtimeRef = process.env.E2E_PROJECT_REF || "";

if (runtimeRef !== expectedProjectRef) {
  throw new Error(`E2E_PROJECT_REF mismatch: expected ${expectedProjectRef}, received ${runtimeRef || "(empty)"}`);
}
let parsedSupabaseURL;
try {
  parsedSupabaseURL = new URL(supabaseURL);
} catch {
  throw new Error("NEXT_PUBLIC_SUPABASE_URL is missing or invalid.");
}
if (parsedSupabaseURL.hostname !== `${expectedProjectRef}.supabase.co`) {
  throw new Error("Refusing to run: Supabase URL is not the isolated JOBLY-E2E project.");
}
if (!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
  throw new Error("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is required for the browser smoke.");
}

const modulePath = process.env.PLAYWRIGHT_MODULE_PATH
  || path.resolve(".e2e-tools/node_modules/playwright/index.mjs");
const { chromium } = await import(pathToFileURL(path.resolve(modulePath)).href);
const evidenceDir = path.resolve("artifacts/e2e");
const authSessionReportPath = process.env.E2E_AUTH_SESSION_REPORT_PATH
  ? path.resolve(process.env.E2E_AUTH_SESSION_REPORT_PATH)
  : path.join(evidenceDir, "auth-session-smoke.json");
await mkdir(evidenceDir, { recursive: true });

const results = [];
const pageErrors = [];
const homeStatsResponses = [];
let browser = null;
let activeCheckId = "JOBLY-E2E-AUTH-001";

try {
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
    locale: "fr-FR",
  });
  // When the isolated server key is absent, test the real rendered UI only.
  // Intercept exactly the public aggregate; no authenticated API is mocked.
  const publicUiOnly = process.env.B1_PUBLIC_UI_ONLY === "1";
  if (publicUiOnly) await context.route("**/api/public/home-stats", route => route.fulfill({
    status: 200, contentType: "application/json",
    body: JSON.stringify({offersCount: 0, talentsCount: 0, updatedAt: new Date().toISOString()})
  }));
  const page = await context.newPage();
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("response", (response) => {
    if (new URL(response.url()).pathname === "/api/public/home-stats") {
      homeStatsResponses.push(response.status());
    }
  });

  // JOBLY-E2E-AUTH-001 — public welcome screen renders without a session.
  const homeStatsResponsePromise = page.waitForResponse(
    (response) => new URL(response.url()).pathname === "/api/public/home-stats",
    { timeout: 15000 },
  );
  const homeResponse = await page.goto(baseURL, { waitUntil: "domcontentloaded", timeout: 30000 });
  assert.ok(homeResponse && homeResponse.status() < 500, `Home route returned ${homeResponse?.status() ?? "no response"}`);
  await page.locator('img[alt="JOBLY — Your Career OS"]').waitFor({ state: "visible", timeout: 15000 });
  activeCheckId = "JOBLY-E2E-HOME-001";
  const homeStatsResponse = await homeStatsResponsePromise;
  assert.equal(homeStatsResponse.status(), 200, `Homepage stats API must return HTTP 200; got ${homeStatsResponse.status()}.`);
  const homeStats = await homeStatsResponse.json();
  assert.ok(Number.isFinite(homeStats.offersCount) && homeStats.offersCount >= 0, "Homepage offers count is invalid.");
  assert.ok(Number.isFinite(homeStats.talentsCount) && homeStats.talentsCount >= 0, "Homepage talent count is invalid.");
  assert.ok(typeof homeStats.updatedAt === "string" && Number.isFinite(Date.parse(homeStats.updatedAt)), "Homepage stats timestamp is invalid.");
  const pageText = await page.locator("body").innerText();
  assert.ok(pageText.trim().length > 80, "Public home screen is unexpectedly empty.");
  await page.screenshot({ path: path.join(evidenceDir, "auth-home-desktop.png"), fullPage: true });
  results.push({ id: "JOBLY-E2E-AUTH-001", status: "PASS", evidence: "auth-home-desktop.png" });
  if (!publicUiOnly) results.push({ id: "JOBLY-E2E-HOME-001", status: "PASS", evidence: `HTTP 200 · ${homeStats.offersCount} offres · ${homeStats.talentsCount} talents` });
  activeCheckId = "JOBLY-E2E-AUTH-002";

  // JOBLY-E2E-AUTH-002 — the merged welcome renders the real sign-in form directly.
  const entryForm = page.locator(".jobly-login-form");
  await entryForm.waitFor({ state: "visible", timeout: 15000 });
  assert.equal(await entryForm.count(), 1, "Exactly one login form must be rendered.");
  assert.ok(await entryForm.getByRole("button", { name: /Se connecter/i }).isEnabled(), "Direct sign-in is not usable.");
  const username = page.locator('input[autocomplete="username"]');
  await username.waitFor({ state: "visible", timeout: 15000 });
  const password = page.locator('input[autocomplete="current-password"]');
  await password.waitFor({ state: "visible", timeout: 5000 });
  assert.ok(await page.getByRole("button", { name: /google/i }).count(), "Google sign-in control is missing.");
  await page.screenshot({ path: path.join(evidenceDir, "auth-login-desktop.png"), fullPage: true });
  results.push({ id: "JOBLY-E2E-AUTH-002", status: "PASS", evidence: "auth-login-desktop.png" });

  activeCheckId = "JOBLY-E2E-AUTH-003";
  // JOBLY-E2E-AUTH-003 — password visibility control is reversible.
  const showPassword = page.getByRole("button", { name: "Afficher le mot de passe" });
  await showPassword.click();
  assert.equal(await password.getAttribute("type"), "text", "Password is not revealed after the visibility control is used.");
  await page.getByRole("button", { name: "Masquer le mot de passe" }).click();
  assert.equal(await password.getAttribute("type"), "password", "Password visibility control did not return to masked state.");
  results.push({ id: "JOBLY-E2E-AUTH-003", status: "PASS", evidence: "auth-login-desktop.png" });
  activeCheckId = "JOBLY-E2E-AUTH-004";

  // JOBLY-E2E-AUTH-004 — signup form navigation and mandatory identity fields.
  await page.getByRole("button", { name: "Créer un compte" }).click();
  await page.locator('input[autocomplete="family-name"]').waitFor({ state: "visible", timeout: 10000 });
  await page.locator('input[autocomplete="given-name"]').waitFor({ state: "visible", timeout: 5000 });
  await page.locator('input[autocomplete="tel"]').waitFor({ state: "visible", timeout: 5000 });
  await page.locator('input[autocomplete="email"]').waitFor({ state: "visible", timeout: 5000 });
  await page.screenshot({ path: path.join(evidenceDir, "auth-signup-desktop.png"), fullPage: true });
  results.push({ id: "JOBLY-E2E-AUTH-004", status: "PASS", evidence: "auth-signup-desktop.png" });
  activeCheckId = "JOBLY-E2E-AUTH-005";

  // JOBLY-E2E-AUTH-005 — actual layout, scrolling and access across viewport classes.
  const mobile = await context.newPage();
  mobile.on("pageerror", (error) => pageErrors.push(error.message));
  const layoutEvidence = [];
  let dimensions = null;
  for (const [width, height] of [[280, 568], [390, 844], [768, 900], [1024, 768], [1440, 900]]) {
    await mobile.setViewportSize({ width, height });
    // Deep link and ordinary entry must expose the same real form.
    const target = width === 768 ? new URL("?screen=login", baseURL).href : baseURL;
    await mobile.goto(target, { waitUntil: "domcontentloaded", timeout: 30000 });
    await mobile.locator('img[alt="JOBLY — Your Career OS"]').waitFor({ state: "visible", timeout: 15000 });
    await mobile.locator(".jobly-entry-photo").waitFor({ state: "visible", timeout: 10000 });
    await mobile.waitForFunction(() => {
      const photo = document.querySelector(".jobly-entry-photo");
      return photo instanceof HTMLImageElement && photo.complete && photo.naturalWidth > 0;
    }, null, { timeout: 15000 });
    const form = mobile.locator(".jobly-login-form");
    await form.waitFor({ state: "visible", timeout: 15000 });
    assert.equal(await form.count(), 1, "Unexpected duplicated sign-in form at " + width);
    const viewportDimensions = await mobile.evaluate(() => ({
      viewport: window.innerWidth,
      document: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
      height: window.innerHeight,
      scrollHeight: document.scrollingElement.scrollHeight,
    }));
    assert.ok(viewportDimensions.document <= width + 1 && viewportDimensions.body <= width + 1, "Horizontal overflow at " + width + ": " + JSON.stringify(viewportDimensions));
    const copy = await mobile.locator(".jobly-entry-editorial").boundingBox();
    const heading = await mobile.locator(".jobly-entry-heading").boundingBox();
    const messageRegion = await mobile.locator(".jobly-entry-floating-messages").boundingBox();
    const photo = await mobile.locator(".jobly-entry-photo").boundingBox();
    const panel = await mobile.locator(".jobly-entry-panel").boundingBox();
    const formBox = await form.boundingBox();
    assert.ok(copy && heading && messageRegion && photo && panel && formBox, "Missing portal layout at " + width);
    const overlaps = (a,b) => Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)>1 && Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)>1;
    // Full-bleed image is intentional behind the sole centered access panel.
    const geometry = await mobile.evaluate(() => {
      const root = document.querySelector(".jobly-entry-layout");
      const panel = document.querySelector(".jobly-entry-panel");
      const photo = document.querySelector(".jobly-entry-photo");
      const a = root.getBoundingClientRect(), b = panel.getBoundingClientRect(), c = photo.getBoundingClientRect();
      const panelStyle = getComputedStyle(panel);
      return {
        fullBackground: Math.abs(a.left-c.left)<=1 && Math.abs(a.top-c.top)<=1 && Math.abs(a.width-c.width)<=1 && Math.abs(a.height-c.height)<=1,
        centered: Math.abs((a.left+a.right)/2-(b.left+b.right)/2)<=1,
        photoPosition: getComputedStyle(photo).objectPosition,
        radius: panelStyle.borderRadius,
        blur: panelStyle.backdropFilter,
        photoFilter: getComputedStyle(photo).filter,
        photoOpacity: getComputedStyle(photo).opacity,
        panelAlpha: Number(panelStyle.backgroundColor.match(/rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\)/)?.[1] ?? 1),
        cards: document.querySelectorAll(".jobly-entry-panel").length,
        panelWidth: b.width,
        promoCards: Array.from(document.querySelectorAll(".jobly-entry-benefit")).map(el => { const style=getComputedStyle(el); return style.boxShadow!=="none" && style.borderTopWidth!=="0px" && style.backgroundColor!=="rgba(0, 0, 0, 0)" && Boolean(el.querySelector(".jobly-entry-benefit-icon")); }),
      };
    });
    assert.ok(geometry.fullBackground && geometry.centered, "Background/panel geometry incorrect at " + width + ": " + JSON.stringify(geometry));
    assert.equal(geometry.photoPosition,"50% 50%");
    assert.equal(geometry.radius,"0px");
    assert.equal(geometry.blur,"none","Access panel must not blur the underlying photo");
    assert.equal(geometry.photoFilter,"none","Background photo must remain sharp");
    assert.equal(geometry.photoOpacity,"1","Background photo must be fully opaque");
    assert.ok(Math.abs(geometry.panelAlpha - .20) <= .01,"Access panel must have 80% transparency");
    assert.equal(geometry.cards,1);
    assert.ok(geometry.panelWidth <= 391, "Access panel is not compact");
    assert.equal(geometry.promoCards.length,4);
    assert.ok(geometry.promoCards.every(Boolean), "Original benefit tiles must all be restored");
    assert.ok(heading.y + heading.height <= panel.y + 1 && Math.abs(heading.x + heading.width/2 - (panel.x + panel.width/2)) <= 1, "Headline must be centered above the access panel at " + width);
    assert.ok(copy.y >= panel.y + panel.height - 1, "Benefit tiles must remain below the access panel");
    assert.equal(await mobile.locator(".jobly-entry-floating-tip").count(),25);
    assert.equal(await mobile.locator(".jobly-tip-current").count(),1);
    for (const [kind, count] of [["brand",12],["usage",8],["security",5]]) assert.equal(await mobile.locator('.jobly-entry-floating-tip[data-kind="'+kind+'"]').count(),count);
    assert.ok(!overlaps(messageRegion,panel) && !overlaps(messageRegion,heading),"Floating text overlaps the central access at "+width);
    if (width > 1000) assert.ok(messageRegion.x+messageRegion.width <= panel.x+1,"Desktop messages must remain exclusively on the left");
    else assert.ok(messageRegion.y >= panel.y+panel.height-1,"Mobile messages must remain below the central access");
    assert.equal(await mobile.locator(".jobly-entry-photo-shade").count(),0,"No tint or veil may cover the original photo");
    assert.equal(await mobile.locator(".jobly-entry-visual img").count(),1,"Only the selected original background photo may be displayed");
    assert.ok(!overlaps(copy,panel) && !overlaps(copy,formBox),"Editorial text overlaps login at " + width);
    assert.ok(formBox.x >= -1 && formBox.x + formBox.width <= width + 1, "Form leaves the viewport at " + width);
    const brandFooter = mobile.locator(".jobly-entry-site-footer");
    assert.equal(await brandFooter.count(),1);
    assert.equal(await brandFooter.locator("span").innerText(),"Copyright © 2026 NAXA, All rights reserved");
    await mobile.waitForFunction(() => [...document.querySelectorAll(".jobly-entry-site-footer img")].length === 2 && [...document.querySelectorAll(".jobly-entry-site-footer img")].every(img => img.complete && img.naturalWidth > 0),null,{timeout:15000});
    const footerGeometry = await brandFooter.evaluate(el => {
      const [left,right] = [...el.querySelectorAll("img")].map(img=>img.getBoundingClientRect());
      const center = el.querySelector("span").getBoundingClientRect();
      const outer = el.getBoundingClientRect();
      return left.right <= center.left+1 && center.right <= right.left+1 && Math.abs((center.left+center.right)/2-(outer.left+outer.right)/2)<=1;
    });
    assert.ok(footerGeometry,"Footer branding is not aligned at "+width);
    const submit = form.locator('button[type="submit"]');
    await submit.scrollIntoViewIfNeeded();
    const reachable = await submit.evaluate(el => {
      const r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      return r.top >= -1 && r.bottom <= innerHeight+1 && (hit === el || el.contains(hit));
    });
    assert.ok(reachable, "Submit is clipped or covered at " + width);
    const signup = mobile.getByRole("button", {name:"Créer un compte",exact:true});
    await signup.scrollIntoViewIfNeeded();
    assert.ok(await signup.isEnabled(), "Signup inaccessible at " + width);
    if (height <= 568) assert.ok(viewportDimensions.scrollHeight > height + 1,"Compact screen must expose document scrolling");
    if (viewportDimensions.scrollHeight > height + 1) {
      const scrollProof = await mobile.evaluate(() => {
        const scroller = document.scrollingElement;
        const old = scroller.scrollTop;
        scroller.scrollTop = scroller.scrollHeight;
        const bottom = scroller.scrollTop;
        scroller.scrollTop = old;
        return bottom;
      });
      assert.ok(scrollProof > 0, "Vertical document scrolling is locked at " + width);
      await brandFooter.scrollIntoViewIfNeeded();
      assert.ok(await brandFooter.evaluate(el=>{const r=el.getBoundingClientRect();return r.top>=-1 && r.bottom<=innerHeight+1}),"Footer is unreachable at "+width);
    }
    layoutEvidence.push({width,height,...viewportDimensions,submitReachable:reachable});
    if (width === 390) {
      dimensions = viewportDimensions;
      await mobile.screenshot({ path: path.join(evidenceDir, "auth-home-mobile.png"), fullPage: true });
    }
  }
  // Language and recovery round trip, no recovery submission or external mail.
  const savedUsername = "jobly-ui-check";
  await mobile.locator('input[autocomplete="username"]').fill(savedUsername);
  for (const locale of [
    { language: "English", login: /Sign in/i, forgot: "Forgot password?", back: /Back to sign in/i },
    { language: "Français", login: /Se connecter/i, forgot: "Mot de passe oublié ?", back: /Retour à la connexion/i },
  ]) {
    await mobile.getByRole("button",{name:locale.language,exact:true}).click();
    const form = mobile.locator(".jobly-login-form");
    await form.getByRole("button",{name:locale.login}).waitFor({state:"visible"});
    await form.getByRole("button",{name:locale.forgot,exact:true}).click();
    await mobile.locator('input[autocomplete="email"]').waitFor({state:"visible"});
    assert.equal(await form.count(),0,"Recovery must not display a duplicate login form.");
    const back = mobile.getByRole("button",{name:locale.back});
    await back.waitFor({state:"visible"});
    assert.equal(await back.count(),1,"Recovery return must be unique.");
    assert.equal(await back.getAttribute("type"),"button","Return must not submit recovery.");
    assert.ok(await back.isEnabled(),"Recovery return unavailable.");
    await back.click();
    await form.waitFor({state:"visible"});
    assert.equal(await form.count(),1,"Return must restore a single login form.");
    assert.equal(await mobile.locator('input[autocomplete="email"]').count(),0,"Recovery screen must be unmounted.");
    assert.equal(await form.locator('input[autocomplete="username"]').inputValue(),savedUsername,"Return lost the existing username.");
    assert.equal(await form.locator('[role="alert"]').count(),0,"Recovery status leaked into sign-in.");
  }
  // A single original photo must remain unchanged even with motion enabled.
  const background = mobile.locator(".jobly-entry-visual img");
  const originalPath = "/design-images/vecteezy_a-group-of-business-people-are-standing-in-a-line_70259235.jpeg";
  await mobile.bringToFront();
  await mobile.emulateMedia({ reducedMotion:"no-preference" });
  await mobile.waitForFunction(() => !document.hidden && !matchMedia("(prefers-reduced-motion: reduce)").matches, null, {timeout:10000});
  await mobile.waitForFunction(() => {
    const img = document.querySelector(".jobly-entry-visual img");
    return img instanceof HTMLImageElement && img.complete && img.naturalWidth > 0;
  }, null, {timeout:20000});
  const assertOriginalPhoto = async () => {
    assert.equal(await background.count(),1);
    assert.equal(await background.evaluate(img => decodeURIComponent(new URL(img.currentSrc).pathname)),originalPath);
    assert.equal(await background.evaluate(img => getComputedStyle(img).opacity),"1");
    assert.equal(await background.evaluate(img => getComputedStyle(img).filter),"none");
  };
  await assertOriginalPhoto();
  const activeTip = mobile.locator(".jobly-tip-current");
  const firstTip = await activeTip.innerText();
  const firstSlot = await activeTip.getAttribute("data-slot");
  await mobile.waitForFunction(text => {
    const tip=document.querySelector(".jobly-tip-current");
    return Boolean(tip && tip.textContent !== text);
  },firstTip,{timeout:14000});
  assert.notEqual(await activeTip.getAttribute("data-slot"),firstSlot,"Successive desktop phrases must change position");
  assert.equal(await activeTip.evaluate(el=>getComputedStyle(el).transitionDuration.split(",")[0].trim()),"1.2s");
  await assertOriginalPhoto();
  await mobile.emulateMedia({ reducedMotion:"reduce" });
  results.push({ id: "JOBLY-E2E-AUTH-005", status: "PASS", evidence: "auth-home-mobile.png · 5 viewports · direct/deep-link login · locale · recovery navigation" });

  // JOBLY-E2E-AUTH-008..013 — protected Talent APIs deny anonymous visitors.
  // This checks the authorization boundary only; it never uses a real account token.
  const protectedApiChecks = [
    { id: "JOBLY-E2E-AUTH-008", path: "/api/profile" },
    { id: "JOBLY-E2E-AUTH-009", path: "/api/jobs" },
    { id: "JOBLY-E2E-AUTH-010", path: "/api/applications" },
    { id: "JOBLY-E2E-AUTH-011", path: "/api/talent/ai-bonus" },
    { id: "JOBLY-E2E-AUTH-012", path: "/api/talent/cv/original" },
    { id: "JOBLY-E2E-AUTH-013", path: "/api/career-journey" },
  ];
  for (const endpoint of protectedApiChecks) {
    activeCheckId = endpoint.id;
    const response = await page.evaluate(async (url) => {
      const result = await fetch(url, { method: "GET", credentials: "include", cache: "no-store" });
      return { status: result.status };
    }, endpoint.path);
    assert.equal(
      response.status,
      401,
      `Protected endpoint ${endpoint.path} must reject an anonymous visitor with HTTP 401; got ${response.status}.`,
    );
    results.push({ id: endpoint.id, status: "PASS", evidence: endpoint.path + " → HTTP 401" });
  }

  assert.deepEqual(pageErrors, [], "Uncaught browser errors occurred during the auth UI journey.");

  const homeStatsUnavailable = homeStatsResponses.some((status) => status >= 500);

  activeCheckId = "JOBLY-E2E-AUTH-006";
  // AUTH-006/007 are covered by the separate, real Supabase Auth lifecycle smoke.
  // Reconcile only a recent, complete PASS report from this exact JOBLY-E2E project.
  let authLifecycleEvidence = {
    status: "BLOCKED",
    sourceReport: path.basename(authSessionReportPath),
    reason: "Rapport Auth séparé absent, incomplet ou périmé.",
  };
  try {
    const authReport = JSON.parse(await readFile(authSessionReportPath, "utf8"));
    const ageMs = Date.now() - Date.parse(authReport.createdAt);
    const expectedRoles = ["TALENT", "RECRUITER", "PARTNER"];
    const accountsValid =
      Array.isArray(authReport.accounts) &&
      authReport.accounts.length === expectedRoles.length &&
      expectedRoles.every((role) => authReport.accounts.some((account) => account.role === role && account.status === "PASS"));
    const checksValid =
      Array.isArray(authReport.checks) &&
      authReport.checks.length === 12 &&
      authReport.checks.every((check) => check.status === "PASS");
    const fresh = Number.isFinite(ageMs) && ageMs >= -300000 && ageMs <= 6 * 60 * 60 * 1000;
    const valid =
      authReport.status === "PASS" &&
      authReport.environment === "JOBLY-E2E" &&
      authReport.projectRef === expectedProjectRef &&
      authReport.externalMessagesSent === false &&
      accountsValid &&
      checksValid &&
      fresh;

    authLifecycleEvidence = {
      status: valid ? "PASS" : "BLOCKED",
      sourceReport: "auth-session-smoke.json",
      createdAt: authReport.createdAt ?? null,
      checksPassed: Array.isArray(authReport.checks)
        ? authReport.checks.filter((check) => check.status === "PASS").length
        : 0,
      accounts: accountsValid ? expectedRoles : [],
      ageMinutes: Number.isFinite(ageMs) ? Math.round(ageMs / 60000) : null,
      reason: valid ? null : "Le rapport Auth ne satisfait pas les critères de fraîcheur, de projet ou de complétude (12/12 et 3 rôles).",
    };

    if (valid) {
      results.push({
        id: "JOBLY-E2E-AUTH-006",
        status: "PASS",
        evidence: "auth-session-smoke.json · 3 comptes synthétiques JOBLY-E2E confirmés",
      });
      results.push({
        id: "JOBLY-E2E-AUTH-007",
        status: "PASS",
        evidence: "auth-session-smoke.json · 3 connexions, vérifications de jeton et renouvellements de session",
      });
    }
  } catch {
    authLifecycleEvidence.reason = "Impossible de lire artifacts/e2e/auth-session-smoke.json.";
  }

  const report = {
    createdAt: new Date().toISOString(),
    runId: process.env.GITHUB_RUN_ID || "local",
    commit: process.env.GITHUB_SHA || "unknown",
    environment: "JOBLY-E2E",
    projectRef: expectedProjectRef,
    baseURL,
    executed: results.length,
    passed: results.filter((result) => result.status === "PASS").length,
    failed: results.filter((result) => result.status === "FAIL").length,
    blocked: [...(publicUiOnly ? [{id:"JOBLY-E2E-HOME-001",status:"BLOCKED",reason:"Compte agrégé simulé : clé serveur E2E absente."}] : []), ...(authLifecycleEvidence.status === "PASS" ? [] : [
      { id: "JOBLY-E2E-AUTH-006", status: "BLOCKED", reason: authLifecycleEvidence.reason },
      { id: "JOBLY-E2E-AUTH-007", status: "BLOCKED", reason: authLifecycleEvidence.reason },
    ])],
    authLifecycleEvidence,
    publicUiOnly,
    results,
    mobileDimensions: dimensions,
    layoutEvidence,
    pageErrors,
    homeStatsResponses,
    limitations: [
      "The script does not submit signup, OTP, payment, application, email or external-provider requests.",
      "No service_role key, admin password, or Production credential is read or used.",
      "AUTH-006/007 are PASS only when a recent 12/12 authenticated-role session report for JOBLY-E2E is present; otherwise they remain BLOCKED.",
      "Homepage statistics are served by a zero-argument aggregate RPC; public roles cannot read the underlying Job or Profile tables.",
    ],
  };
  await writeFile(path.join(evidenceDir, "lot1-auth-ui-smoke.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify(report, null, 2));
  await mobile.close();
  await context.close();
} catch (error) {
  const failureText = error instanceof Error ? error.stack || error.message : String(error);
  await writeFile(path.join(evidenceDir, "failure.txt"), failureText);
  if (!results.some((result) => result.id === activeCheckId && result.status === "FAIL")) {
    results.push({ id: activeCheckId, status: "FAIL", evidence: error instanceof Error ? error.message : String(error) });
  }
  const authLifecycleEvidence = {
    status: "BLOCKED",
    sourceReport: path.basename(authSessionReportPath),
    reason: "Le smoke UI s'est interrompu avant la réconciliation du cycle Auth séparé.",
  };
  const failedReport = {
    createdAt: new Date().toISOString(),
    runId: process.env.GITHUB_RUN_ID || "local",
    commit: process.env.GITHUB_SHA || "unknown",
    environment: "JOBLY-E2E",
    projectRef: expectedProjectRef,
    baseURL,
    executed: results.length,
    passed: results.filter((result) => result.status === "PASS").length,
    failed: results.filter((result) => result.status === "FAIL").length,
    blocked: [
      { id: "JOBLY-E2E-AUTH-006", status: "BLOCKED", reason: authLifecycleEvidence.reason },
      { id: "JOBLY-E2E-AUTH-007", status: "BLOCKED", reason: authLifecycleEvidence.reason },
    ],
    authLifecycleEvidence,
    results,
    mobileDimensions: null,
    pageErrors,
    homeStatsResponses,
    failure: {
      name: error instanceof Error ? error.name : "Error",
      message: error instanceof Error ? error.message : String(error),
      stack: failureText,
    },
  };
  await writeFile(
    path.join(evidenceDir, "lot1-auth-ui-smoke.json"),
    JSON.stringify(failedReport, null, 2) + "\n",
    { encoding: "utf8", mode: 0o600 },
  );
  console.error(failureText);
  process.exitCode = 1;
} finally {
  await browser?.close().catch(() => undefined);
}
