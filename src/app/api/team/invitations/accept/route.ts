import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { authorizeMonetaRequest } from "@/lib/auth/authorize-request";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: noStore });
  const body = await request.json().catch(() => null) as { token?: unknown } | null;
  const token = typeof body?.token === "string" ? body.token.trim() : "";
  if (!token || token.length > 256) return NextResponse.json({ error: "A valid invitation token is required." }, { status: 400, headers: noStore });
  try {
    const service = createSupabaseServiceClient();
    const hash = createHash("sha256").update(token).digest("hex");
    const { data: invitation, error: lookupError } = await service.from("workspace_invitations").select("id,workspace_id,role,expires_at,accepted_at").eq("token_hash", hash).maybeSingle();
    if (lookupError) throw lookupError;
    if (!invitation || invitation.accepted_at || Date.parse(invitation.expires_at) <= Date.now()) return NextResponse.json({ error: "This invitation is missing, expired or already used." }, { status: 410, headers: noStore });
    const { error: memberError } = await service.from("workspace_members").upsert({ workspace_id: invitation.workspace_id, user_id: auth.userId, role: invitation.role, invited_by: auth.userId }, { onConflict: "workspace_id,user_id" });
    if (memberError) throw memberError;
    const { error: acceptError } = await service.from("workspace_invitations").update({ accepted_at: new Date().toISOString(), accepted_by: auth.userId }).eq("id", invitation.id);
    if (acceptError) throw acceptError;
    return NextResponse.json({ workspaceId: invitation.workspace_id, role: invitation.role }, { headers: noStore });
  } catch (error) {
    console.error("Invitation acceptance failed", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "The invitation could not be accepted." }, { status: 503, headers: noStore });
  }
}
