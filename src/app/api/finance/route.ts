import { NextResponse } from "next/server";
import { authorizeMonetaRequest } from "@/lib/auth/authorize-request";
import { getWorkspaceFinance } from "@/lib/workspace-finance";
export const runtime = "nodejs";
export async function GET(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized)
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  const id = new URL(request.url).searchParams.get("workspaceId") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(id))
    return NextResponse.json({ error: "Choose a workspace." }, { status: 400 });
  try {
    return NextResponse.json(
      { data: await getWorkspaceFinance(auth.supabase, id) },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Financial records could not be loaded." },
      { status: 503 },
    );
  }
}
