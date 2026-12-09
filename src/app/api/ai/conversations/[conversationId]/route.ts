import { NextResponse } from "next/server";
import { authorizeMonetaRequest } from "@/lib/auth/authorize-request";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store" };

export async function GET(request: Request, { params }: { params: Promise<{ conversationId: string }> }) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: noStore });
  const { conversationId } = await params;
  const { data: conversation, error: conversationError } = await auth.supabase.from("ai_conversations").select("id,workspace_id,title,model,created_at,updated_at").eq("id", conversationId).eq("user_id", auth.userId).maybeSingle();
  if (conversationError || !conversation) return NextResponse.json({ error: "Conversation not found." }, { status: 404, headers: noStore });
  const { data: messages, error: messageError } = await auth.supabase.from("ai_messages").select("id,role,content,model,evidence,created_at").eq("conversation_id", conversationId).eq("user_id", auth.userId).order("created_at", { ascending: true });
  if (messageError) return NextResponse.json({ error: "Conversation messages could not be loaded." }, { status: 503, headers: noStore });
  return NextResponse.json({ data: { conversation, messages: messages ?? [] } }, { headers: noStore });
}
