import { NextResponse } from "next/server";
import { authorizeMonetaRequest } from "@/lib/auth/authorize-request";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: noStore });
  const workspaceId = new URL(request.url).searchParams.get("workspaceId");
  let query = auth.supabase.from("ai_conversations").select("id,workspace_id,title,model,created_at,updated_at").eq("user_id", auth.userId).order("updated_at", { ascending: false }).limit(50);
  if (workspaceId) query = query.eq("workspace_id", workspaceId);
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: "Conversations could not be loaded." }, { status: 503, headers: noStore });
  return NextResponse.json({ data: data ?? [] }, { headers: noStore });
}

export async function DELETE(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: noStore });
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "A valid conversation id is required." }, { status: 400, headers: noStore });
  const { error } = await auth.supabase.from("ai_conversations").delete().eq("id", id).eq("user_id", auth.userId);
  if (error) return NextResponse.json({ error: "Conversation could not be deleted." }, { status: 503, headers: noStore });
  return NextResponse.json({ ok: true }, { headers: noStore });
}
