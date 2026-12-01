
import { jwtVerify, createRemoteJWKSet } from "npm:jose@6";
import { createClient } from "npm:@supabase/supabase-js@2";
import { ingestHarvestItems } from "./harvest-core.ts";

const JWKS = createRemoteJWKSet(new URL("https://token.actions.githubusercontent.com/.well-known/jwks"));
const ISSUER = "https://token.actions.githubusercontent.com";
const AUDIENCE = "jobly-harvest";
const REPO = "kenzimayaka-glitch/Jobly";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

async function authorize(req: Request) {
  const value = req.headers.get("authorization") ?? "";
  if (!value.startsWith("Bearer ")) throw new Error("Missing GitHub Actions OIDC token");
  const token = value.slice(7);
  const { payload } = await jwtVerify(token, JWKS, { issuer: ISSUER, audience: AUDIENCE });
  if (payload.repository !== REPO || payload.ref !== "refs/heads/main") {
    throw new Error("Unauthorized repository/ref");
  }
  return payload;
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ message: "POST required" }, 405);
  try {
    await authorize(req);
    const body = await req.json();
    const items = Array.isArray(body?.items) ? body.items : [];
    if (!items.length) return json({ insertedOrRefreshed: 0, skipped: 0, expired: 0 });
    if (items.length > 500) return json({ message: "Batch exceeds 500 items" }, 413);

    const secretKeys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    const serviceKey = secretKeys.default;
    if (!serviceKey) return json({ message: "Supabase service key is not configured" }, 500);
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, serviceKey);

    return await ingestHarvestItems(admin, items);
  } catch (e) {
    return json({ message: e instanceof Error ? e.message : String(e) }, 401);
  }
});
