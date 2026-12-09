import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { getAuthBridgeConfiguration } from "@/lib/auth/config";
import { issueMonetaAccessToken } from "@/lib/auth/tokens";

export const runtime = "nodejs";

type TelegramMessage = { message_id: number; text?: string; chat: { id: number; type: string }; from?: { id: number; username?: string } };
type TelegramUpdate = { update_id: number; message?: TelegramMessage };

function sendTelegram(chatId: number, text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) return Promise.resolve(false);
  return fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: chatId, text: text.slice(0, 4096), disable_web_page_preview: true }) }).then((response) => response.ok).catch(() => false);
}

function authorised(request: Request) {
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  return Boolean(expected && request.headers.get("x-telegram-bot-api-secret-token") === expected);
}

export async function POST(request: Request) {
  if (!authorised(request)) return NextResponse.json({ error: "Invalid webhook secret." }, { status: 401 });
  const update = await request.json().catch(() => null) as TelegramUpdate | null;
  const message = update?.message;
  if (!message || typeof message.chat?.id !== "number" || typeof message.text !== "string") return NextResponse.json({ ok: true });
  const chatId = message.chat.id;
  const text = message.text.trim();
  const service = createSupabaseServiceClient();
  const config = getAuthBridgeConfiguration();

  if (text.startsWith("/start")) {
    const token = text.slice(6).trim();
    if (!token) { await sendTelegram(chatId, "Welcome to Moneta. Open Account → Telegram in your Moneta dashboard to link this chat securely."); return NextResponse.json({ ok: true }); }
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const { data: link, error: linkError } = await service.from("telegram_link_tokens").select("id,user_id,workspace_id,expires_at,used_at").eq("token_hash", tokenHash).maybeSingle();
    if (linkError || !link || link.used_at || Date.parse(link.expires_at) <= Date.now()) { await sendTelegram(chatId, "That Moneta link has expired or was already used. Create a fresh link in Account → Telegram."); return NextResponse.json({ ok: true }); }
    const { error: connectionError } = await service.from("telegram_connections").upsert({ telegram_user_id: chatId, telegram_username: message.from?.username ?? null, user_id: link.user_id, workspace_id: link.workspace_id, last_seen_at: new Date().toISOString() }, { onConflict: "telegram_user_id" });
    if (connectionError) { await sendTelegram(chatId, "I couldn’t finish linking this chat. Please create a new link and try again."); return NextResponse.json({ ok: true }); }
    await service.from("telegram_link_tokens").update({ used_at: new Date().toISOString() }).eq("id", link.id);
    await sendTelegram(chatId, "Your Moneta account is linked. Ask about your selected workspace, market context or wallet activity. I’ll only use evidence your account can access.");
    return NextResponse.json({ ok: true });
  }

  const { data: connection } = await service.from("telegram_connections").select("id,user_id,workspace_id,conversation_id").eq("telegram_user_id", chatId).maybeSingle();
  if (!connection) { await sendTelegram(chatId, "This chat isn’t linked yet. Open Account → Telegram in Moneta and use the secure link."); return NextResponse.json({ ok: true }); }
  if (text === "/help") { await sendTelegram(chatId, "Ask Moneta about your linked workspace, wallet activity or market context. Use /workspace <workspace-id> to switch workspaces. Moneta is read-only here: it never signs or moves funds."); return NextResponse.json({ ok: true }); }
  if (text.startsWith("/workspace ")) {
    const workspaceId = text.slice(11).trim();
    const { data: membership } = await service.from("workspace_members").select("workspace_id").eq("workspace_id", workspaceId).eq("user_id", connection.user_id).maybeSingle();
    if (!membership) await sendTelegram(chatId, "I can’t switch to that workspace because your account doesn’t have access.");
    else { await service.from("telegram_connections").update({ workspace_id: workspaceId, conversation_id: null, last_seen_at: new Date().toISOString() }).eq("id", connection.id); await sendTelegram(chatId, "Workspace switched. Your next question will use that workspace."); }
    return NextResponse.json({ ok: true });
  }
  if (!config.configured) { await sendTelegram(chatId, "Moneta authentication is not configured on this deployment yet."); return NextResponse.json({ ok: true }); }
  try {
    const session = await issueMonetaAccessToken(connection.user_id, config.value);
    const baseUrl = (process.env.NEXT_PUBLIC_APP_URL?.trim() || new URL(request.url).origin).replace(/\/$/, "");
    const response = await fetch(`${baseUrl}/api/ai/chat`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.accessToken}` }, body: JSON.stringify({ question: text, workspaceId: connection.workspace_id, conversationId: connection.conversation_id }) });
    const payload = await response.json().catch(() => null) as { answer?: string; conversationId?: string; error?: string } | null;
    if (!response.ok || !payload?.answer) { await sendTelegram(chatId, payload?.error ?? "Moneta couldn’t retrieve a grounded answer right now."); return NextResponse.json({ ok: true }); }
    if (payload.conversationId) await service.from("telegram_connections").update({ conversation_id: payload.conversationId, last_seen_at: new Date().toISOString() }).eq("id", connection.id);
    else await service.from("telegram_connections").update({ last_seen_at: new Date().toISOString() }).eq("id", connection.id);
    await sendTelegram(chatId, payload.answer);
  } catch (error) {
    console.error("Telegram Moneta request failed", error instanceof Error ? error.message : "unknown");
    await sendTelegram(chatId, "Moneta couldn’t complete that request. Nothing was changed.");
  }
  return NextResponse.json({ ok: true });
}
