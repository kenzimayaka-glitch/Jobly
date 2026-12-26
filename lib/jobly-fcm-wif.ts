// Server only. Google STS verifies the signed Vercel token and the provider's
// CEL condition. Local inspection only rejects out-of-scope requests early.
const project = "jobly-c0.6.5.1";
const projectId = "prj_7B3nK76wDdgQbHK4WFz59DsKKYJQ";
const team = "portfolio-5555";
const teamId = "team_YsSebKS6jy4beGaOdVMaKzPO";
const accessType = "urn:ietf:params:oauth:token-type:access_token";
const stsEndpoint = "https://sts.googleapis.com/v1/token";
const fcmScope = "https://www.googleapis.com/auth/firebase.messaging";

function expectedDeployment(raw: string, env: NodeJS.ProcessEnv): boolean {
  if (env.VERCEL !== "1" || env.VERCEL_ENV !== "production" || env.VERCEL_TARGET_ENV !== "production" ||
      env.VERCEL_PROJECT_ID !== projectId || env.VERCEL_PROJECT_NAME !== project ||
      !env.VERCEL_DEPLOYMENT_ID || !/^dpl_[A-Za-z0-9]+$/.test(env.VERCEL_DEPLOYMENT_ID)) return false;
  if (raw.length > 16384 || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(raw)) return false;
  try {
    const [h, p] = raw.split(".");
    const header = JSON.parse(Buffer.from(h, "base64url").toString("utf8"));
    const claims = JSON.parse(Buffer.from(p, "base64url").toString("utf8"));
    const now = Math.floor(Date.now() / 1000);
    return header.alg === "RS256" && typeof header.kid === "string" && header.kid.length > 0 &&
      claims.iss === "https://oidc.vercel.com/" + team && claims.aud === "https://vercel.com/" + team &&
      claims.owner_id === teamId && claims.owner === team && claims.project_id === projectId &&
      claims.project === project && claims.deployment_id === env.VERCEL_DEPLOYMENT_ID &&
      claims.environment === "production" &&
      claims.sub === "owner:" + team + ":project:" + project + ":environment:production" &&
      Number.isSafeInteger(claims.iat) && claims.iat <= now + 30 &&
      Number.isSafeInteger(claims.nbf) && claims.nbf <= now &&
      Number.isSafeInteger(claims.exp) && claims.exp >= now + 60 && claims.exp > claims.iat;
  } catch { return false; }
}

async function requestGoogle(url: string, body: object, bearer?: string) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (bearer) headers.Authorization = "Bearer " + bearer;
  const response = await fetch(url, {
    method: "POST", headers, body: JSON.stringify(body), redirect: "error", cache: "no-store",
    signal: AbortSignal.timeout(6500),
  });
  if (!response.ok) throw Error("Google authorization refused");
  return response.json();
}

function usable(token: unknown): token is string {
  return typeof token === "string" && token.length <= 16384 && /^[A-Za-z0-9._~+\/-]+=*$/.test(token);
}

// No ambient client credentials and no cross-request token cache. Only a
// successful exchange and service-account impersonation can authorize delivery.
export async function joblyFederatedSender(subject: string | null): Promise<string | null> {
  if (process.env.JOBLY_NOTIFICATIONS_ENABLED !== "true") return null;
  return federatedToken(subject);
}

// Only this module may obtain an access token while production delivery is off.
// Never accept a recipient, payload, Google identity or service URL from a caller.
export async function validateJoblyFederatedSender(subject: string | null): Promise<boolean> {
  const env = process.env;
  if (env.JOBLY_NOTIFICATIONS_ENABLED !== "false" ||
      env.JOBLY_FCM_WIF_PROJECT_ID !== "jobly-276db" ||
      env.JOBLY_FCM_WIF_PROJECT_NUMBER !== "158734275847") return false;
  try {
    const bearer = await federatedToken(subject);
    if (!bearer) return false;
    const result = await requestGoogle("https://fcm.googleapis.com/v1/projects/jobly-276db/messages:send", {
      validate_only: true,
      message: {topic: "jobly-ci-" + crypto.randomUUID(), data: {probe: "validation"}},
    }, bearer);
    return typeof result?.name === "string" && /^projects\/jobly-276db\/messages\/[^/]+$/.test(result.name);
  } catch {
    return false;
  }
}

async function federatedToken(subject: string | null): Promise<string | null> {
  const env = process.env;
  const hostId = env.JOBLY_FCM_WIF_PROJECT_ID;
  const hostNumber = env.JOBLY_FCM_WIF_PROJECT_NUMBER;
  if (env.JOBLY_FCM_AUTH_MODE !== "vercel-wif" ||
      env.JOBLY_FCM_SERVICE_ACCOUNT_JSON || !hostId || !hostNumber ||
      !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(hostId) || !/^[1-9][0-9]{5,18}$/.test(hostNumber) ||
      !subject || !expectedDeployment(subject, env)) return null;

  const provider = "//iam.googleapis.com/projects/" + hostNumber +
    "/locations/global/workloadIdentityPools/jobly-fcm-prod/providers/vercel-jobly";
  const serviceAccount = "jobly-fcm-sender@" + hostId + ".iam.gserviceaccount.com";
  try {
    const exchange = await requestGoogle(stsEndpoint, {
      grantType: "urn:ietf:params:oauth:grant-type:token-exchange",
      audience: provider,
      scope: "https://www.googleapis.com/auth/iam",
      requestedTokenType: accessType,
      subjectTokenType: "urn:ietf:params:oauth:token-type:jwt",
      subjectToken: subject,
    });
    if (!usable(exchange.access_token) || exchange.token_type !== "Bearer" ||
        exchange.issued_token_type !== accessType || !Number.isFinite(exchange.expires_in) ||
        exchange.expires_in < 60) throw Error();
    const result = await requestGoogle(
      "https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/" + serviceAccount + ":generateAccessToken",
      {scope: [fcmScope], lifetime: "600s"}, exchange.access_token,
    );
    if (!usable(result.accessToken) || typeof result.expireTime !== "string" ||
        !(Date.parse(result.expireTime) >= Date.now() + 60_000)) throw Error();
    return result.accessToken;
  } catch {
    // Explicitly discard provider response bodies and errors, which may include credentials.
    throw Error("FCM federation unavailable");
  }
}

/** Disposable QA deployment only. No recipients, registration tokens or payloads accepted. */
export async function emulatorOnlyProbe(req: Request): Promise<Response> {
  const headers = {"Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer"};
  const reply = (status: number) => new Response(null, {status, headers});
  if (Date.now() >= Date.parse("2026-12-26T09:00:00Z") ||
      process.env.JOBLY_NOTIFICATIONS_ENABLED !== "false" ||
      process.env.JOBLY_FCM_WIF_PROJECT_ID !== "jobly-276db" ||
      process.env.JOBLY_FCM_WIF_PROJECT_NUMBER !== "158734275847" ||
      req.headers.get("host") !== "jobly-c0651.vercel.app") return reply(404);
  const raw = req.headers.get("authorization") || "";
  if (!/^Bearer [a-f0-9]{64}$/.test(raw)) return reply(401);
  const { createHash, createHmac, timingSafeEqual } = await import("node:crypto");
  // Public verifier of an independent one-use credential held in GitHub Actions.
  const pin = Buffer.from("cf9eb293b60044d3314d810e4797bc4ba441b3a096f850bb6ed088f7feab6a8b", "hex");
  const key = raw.slice(7);
  if (!timingSafeEqual(createHash("sha256").update(key).digest(),pin)) return reply(401);
  const run = req.headers.get("x-jobly-run") || "";
  const step = req.headers.get("x-jobly-step");
  if (new URL(req.url).search || !/^[1-9][0-9]{9,12}$/.test(run) ||
      (req.body && !(await req.body.getReader().read()).done)) return reply(400);
  const topic = "jobly-qa-" + createHmac("sha256",key).update("jobly-emulator/"+run).digest("hex");
  if (step === "topic") return Response.json({topic}, {headers});
  if (step !== "deliver") return reply(400);
  const hex = createHash("sha256").update(topic).digest("hex").slice(0,32);
  const id = [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join("-");
  try {
    const bearer=await federatedToken(req.headers.get("x-vercel-oidc-token"));
    if (!bearer) return reply(503);
    const result = await requestGoogle("https://fcm.googleapis.com/v1/projects/jobly-276db/messages:send", {
      message: {topic, data: {id}, android: {priority:"HIGH",ttl:"120s"}},
    },bearer);
    return reply(typeof result?.name === "string" && /^projects\/jobly-276db\/messages\/[^/]+$/.test(result.name) ? 204 : 502);
  } catch { return reply(503); }
}
