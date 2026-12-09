import { NextResponse } from "next/server";
import { authorizeMonetaRequest } from "@/lib/auth/authorize-request";
import { getWorkspaceIntelligence } from "@/lib/moneta-intelligence";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const workspaceId = new URL(request.url).searchParams.get("workspaceId") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(workspaceId)) return NextResponse.json({ error: "Choose a workspace." }, { status: 400 });
  try {
    return NextResponse.json({ data: await getWorkspaceIntelligence(auth.supabase, workspaceId) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "Intelligence could not be assembled." }, { status: 503 });
  }
}
