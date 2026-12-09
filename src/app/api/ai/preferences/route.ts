import { NextResponse } from "next/server";
import { authorizeMonetaRequest } from "@/lib/auth/authorize-request";
import { availableAiModels } from "@/lib/ai/models";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: noStore });
  const { data, error } = await auth.supabase.from("ai_preferences").select("default_model,temperature,system_notes,updated_at").eq("user_id", auth.userId).maybeSingle();
  if (error) return NextResponse.json({ error: "AI preferences could not be loaded." }, { status: 503, headers: noStore });
  return NextResponse.json({ data: data ?? { default_model: null, temperature: 0.1, system_notes: "", updated_at: null }, models: availableAiModels().map(({ id, provider, label, enabled }) => ({ id, provider, label, enabled })) }, { headers: noStore });
}

export async function PATCH(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: noStore });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const model = typeof body?.defaultModel === "string" ? body.defaultModel.trim() : null;
  const temperature = typeof body?.temperature === "number" ? body.temperature : 0.1;
  const notes = typeof body?.systemNotes === "string" ? body.systemNotes.trim() : "";
  const allowed = availableAiModels().some((item) => item.enabled && item.id === model);
  if (model && !allowed) return NextResponse.json({ error: "That model is not enabled for this deployment." }, { status: 400, headers: noStore });
  if (!Number.isFinite(temperature) || temperature < 0 || temperature > 1 || notes.length > 4000) return NextResponse.json({ error: "Temperature or personal instructions are outside the supported range." }, { status: 400, headers: noStore });
  const { data, error } = await auth.supabase.from("ai_preferences").upsert({ user_id: auth.userId, default_model: model, temperature, system_notes: notes }, { onConflict: "user_id" }).select("default_model,temperature,system_notes,updated_at").single();
  if (error) return NextResponse.json({ error: "AI preferences could not be saved." }, { status: 503, headers: noStore });
  return NextResponse.json({ data }, { headers: noStore });
}
