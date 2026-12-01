import { jwtVerify, createRemoteJWKSet } from "npm:jose@6";
import { createClient } from "npm:@supabase/supabase-js@2";
import { runHarvestProcessorBatch } from "./harvest-core.ts";

const JWKS = createRemoteJWKSet(new URL("https://token.actions.githubusercontent.com/.well-known/jwks"));
const ISSUER = "https://token.actions.githubusercontent.com";
const AUDIENCE = "jobly-harvest";
const REPOSITORY = "kenzimayaka-glitch/Jobly";
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

type AnyRecord = Record<string, any>;

async function authorize(req: Request): Promise<void> {
  const header = req.headers.get("authorization") ?? "";
  if (!header.startsWith("Bearer ")) throw new Error("Missing GitHub Actions OIDC token");
  const { payload } = await jwtVerify(header.slice(7), JWKS, {
    issuer: ISSUER,
    audience: AUDIENCE,
  });
  if (payload.repository !== REPOSITORY || payload.ref !== "refs/heads/main") {
    throw new Error("Unauthorized repository/ref");
  }
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ message: "POST required" }, 405);

  try {
    await authorize(req);
  } catch (error) {
    return json({ message: error instanceof Error ? error.message : "Unauthorized" }, 401);
  }

  try {
    const secretKeys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    const key = secretKeys.default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!key) throw new Error("No privileged Supabase key configured");
    const db = createClient(Deno.env.get("SUPABASE_URL")!, key);

    const body = await req.json().catch(() => ({}));
    return await runHarvestProcessorBatch(db, body);
  } catch (error) {
    console.error("Harvest processor fatal error", error);
    return json({ ok: false, message: error instanceof Error ? error.message : String(error) }, 500);
  }
});
