import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { authorizeMonetaRequest } from "@/lib/auth/authorize-request";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store" };
const idPattern = /^[0-9a-f-]{36}$/i;

export async function GET(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: noStore });
  const { data, error } = await auth.supabase.from("telegram_connections").select("id,telegram_username,workspace_id,linked_at,last_seen_at").eq("user_id", auth.userId).order("linked_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Telegram connections could not be loaded." }, { status: 503, headers: noStore });
  return NextResponse.json({ data: data ?? [], botUsername: process.env.TELEGRAM_BOT_USERNAME ?? null }, { headers: noStore });
}

export async function POST(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: noStore });
  const body = await request.json().catch(() => null) as { workspaceId?: unknown } | null;
  const workspaceId = typeof body?.workspaceId === "string" ? body.workspaceId : null;
  if (workspaceId && !idPattern.test(workspaceId)) return NextResponse.json({ error: "workspaceId is invalid." }, { status: 400, headers: noStore });
  if (workspaceId) {
    const { data: membership } = await auth.supabase.from("workspace_members").select("workspace_id").eq("workspace_id", workspaceId).eq("user_id", auth.userId).maybeSingle();
    if (!membership) return NextResponse.json({ error: "You do not have access to this workspace." }, { status: 403, headers: noStore });
  }
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  const { error } = await auth.supabase.from("telegram_link_tokens").insert({ user_id: auth.userId, workspace_id: workspaceId, token_hash: tokenHash, expires_at: expiresAt });
  if (error) return NextResponse.json({ error: "A Telegram link token could not be created." }, { status: 503, headers: noStore });
  const username = process.env.TELEGRAM_BOT_USERNAME?.trim().replace(/^@/, "");
  return NextResponse.json({ token, expiresAt, botUsername: username ?? null, deepLink: username ? `https://t.me/${username}?start=${encodeURIComponent(token)}` : null }, { headers: noStore });
}

export async function DELETE(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: noStore });
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!idPattern.test(id)) return NextResponse.json({ error: "A valid connection id is required." }, { status: 400, headers: noStore });
  const { error } = await auth.supabase.from("telegram_connections").delete().eq("id", id).eq("user_id", auth.userId);
  if (error) return NextResponse.json({ error: "Telegram connection could not be removed." }, { status: 503, headers: noStore });
  return NextResponse.json({ ok: true }, { headers: noStore });
}
