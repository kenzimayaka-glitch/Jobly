import { NextRequest } from "next/server";
import { adminClient, getAuthUser } from "@/lib/server-auth";
import { reply, profileState, verifiedGoogle } from "@/lib/android-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const token = req.headers.get("authorization")?.match(/^Bearer ([^\s]+)$/i)?.[1];
    if (!token) return reply(401);
    const user = await getAuthUser(req);
    if (!user || !verifiedGoogle(user, token)) return reply(401);
    const state = await profileState(adminClient(), user);
    if (!state) return reply(401);
    return reply(200,state);
  } catch { return reply(503); }
}
