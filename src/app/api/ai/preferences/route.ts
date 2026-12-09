import { NextResponse } from "next/server";
import { authorizeMonetaRequest } from "@/lib/auth/authorize-request";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: noStore });
  const { data, error } = await auth.supabase.from("ai_preferences").select("system_notes,updated_at").eq("user_id", auth.userId).maybeSingle();
  if (error) return NextResponse.json({ error: "AI preferences could not be loaded." }, { status: 503, headers: noStore });
  return NextResponse.json({ data: data ?? { system_notes: "", updated_at: null } }, { headers: noStore });
}

export async function PATCH(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: noStore });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const temperature = typeof body?.temperature === "number" ? body.temperature : 0.1;
  const notes = typeof body?.systemNotes === "string" ? body.systemNotes.trim() : "";
  if (!Number.isFinite(temperature) || temperature < 0 || temperature > 1 || notes.length > 4000) return NextResponse.json({ error: "Temperature or personal instructions are outside the supported range." }, { status: 400, headers: noStore });
  const { data, error } = await auth.supabase.from("ai_preferences").upsert({ user_id: auth.userId, temperature, system_notes: notes }, { onConflict: "user_id" }).select("system_notes,updated_at").single();
  if (error) return NextResponse.json({ error: "AI preferences could not be saved." }, { status: 503, headers: noStore });
  return NextResponse.json({ data }, { headers: noStore });
}
