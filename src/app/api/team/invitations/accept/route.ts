import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { authorizeMonetaRequest } from "@/lib/auth/authorize-request";
export const runtime = "nodejs";
export async function POST(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized)
    return NextResponse.json(
      { error: "Sign in to join a workspace." },
      { status: auth.status },
    );
  const body = await request.json().catch(() => null);
  const token = typeof body?.token === "string" ? body.token.trim() : "";
  if (!token || token.length > 256)
    return NextResponse.json(
      { error: "Enter your invitation code." },
      { status: 400 },
    );
  const { data, error } = await auth.supabase.rpc(
    "accept_workspace_invitation",
    { p_token_hash: createHash("sha256").update(token).digest("hex") },
  );
  return error
    ? NextResponse.json(
        { error: "This invitation is expired, already used, or unavailable." },
        { status: 410 },
      )
    : NextResponse.json(
        { workspaceId: data },
        { headers: { "Cache-Control": "private, no-store" } },
      );
}
