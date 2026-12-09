import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { authorizeMonetaRequest } from "@/lib/auth/authorize-request";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store" };
const idPattern = /^[0-9a-f-]{36}$/i;
const roles = ["admin", "finance_manager", "analyst", "reviewer", "reader"] as const;

export async function GET(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: noStore });
  const workspaceId = new URL(request.url).searchParams.get("workspaceId") ?? "";
  if (!idPattern.test(workspaceId)) return NextResponse.json({ error: "A valid workspaceId is required." }, { status: 400, headers: noStore });
  const { data, error } = await auth.supabase.from("workspace_invitations").select("id,email,role,expires_at,accepted_at,created_at").eq("workspace_id", workspaceId).order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Invitations could not be loaded." }, { status: 503, headers: noStore });
  return NextResponse.json({ data: data ?? [] }, { headers: noStore });
}

export async function POST(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: noStore });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const workspaceId = typeof body?.workspaceId === "string" ? body.workspaceId : "";
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const role = typeof body?.role === "string" ? body.role : "reader";
  if (!idPattern.test(workspaceId) || !/^\S+@\S+\.\S+$/.test(email) || email.length > 320 || !roles.includes(role as typeof roles[number])) return NextResponse.json({ error: "Workspace, email and a supported role are required." }, { status: 400, headers: noStore });
  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await auth.supabase.from("workspace_invitations").insert({ workspace_id: workspaceId, email, role, token_hash: tokenHash, expires_at: expiresAt, invited_by: auth.userId }).select("id,email,role,expires_at,accepted_at,created_at").single();
  if (error) return NextResponse.json({ error: "Invitation could not be created." }, { status: 503, headers: noStore });
  return NextResponse.json({ data, inviteToken: rawToken, note: "Deliver this one-time token through your trusted email channel. Moneta does not send mail from this endpoint." }, { status: 201, headers: noStore });
}
