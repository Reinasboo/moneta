import { NextResponse } from "next/server";
import { authorizeMonetaRequest } from "@/lib/auth/authorize-request";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store" };
const idPattern = /^[0-9a-f-]{36}$/i;

export async function GET(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: noStore });
  const workspaceId = new URL(request.url).searchParams.get("workspaceId");
  if (workspaceId && !idPattern.test(workspaceId)) return NextResponse.json({ error: "workspaceId is invalid." }, { status: 400, headers: noStore });
  let query = auth.supabase.from("ai_memories").select("id,workspace_id,kind,content,source,confidence,created_at").eq("user_id", auth.userId).order("created_at", { ascending: false }).limit(100);
  if (workspaceId) query = query.or(`workspace_id.is.null,workspace_id.eq.${workspaceId}`);
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: "AI memory could not be loaded." }, { status: 503, headers: noStore });
  return NextResponse.json({ data: data ?? [] }, { headers: noStore });
}

export async function POST(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: noStore });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const content = typeof body?.content === "string" ? body.content.trim() : "";
  const workspaceId = typeof body?.workspaceId === "string" ? body.workspaceId : null;
  const kind = body?.kind === "correction" || body?.kind === "context" ? body.kind : "preference";
  if (!content || content.length > 2000 || (workspaceId && !idPattern.test(workspaceId))) return NextResponse.json({ error: "Memory content or workspace is invalid." }, { status: 400, headers: noStore });
  const { data, error } = await auth.supabase.from("ai_memories").insert({ user_id: auth.userId, workspace_id: workspaceId, kind, content, source: "user", confidence: 1 }).select("id,workspace_id,kind,content,source,confidence,created_at").single();
  if (error) return NextResponse.json({ error: "AI memory could not be saved." }, { status: 503, headers: noStore });
  return NextResponse.json({ data }, { status: 201, headers: noStore });
}

export async function DELETE(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: noStore });
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!idPattern.test(id)) return NextResponse.json({ error: "A valid memory id is required." }, { status: 400, headers: noStore });
  const { error } = await auth.supabase.from("ai_memories").delete().eq("id", id).eq("user_id", auth.userId);
  if (error) return NextResponse.json({ error: "AI memory could not be deleted." }, { status: 503, headers: noStore });
  return NextResponse.json({ ok: true }, { headers: noStore });
}
