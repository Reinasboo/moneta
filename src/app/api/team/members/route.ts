import { NextResponse } from "next/server";
import { authorizeMonetaRequest } from "@/lib/auth/authorize-request";
export const runtime = "nodejs";
export async function PATCH(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized)
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await request.json().catch(() => null);
  if (
    !/^[0-9a-f-]{36}$/i.test(body?.workspaceId ?? "") ||
    !/^[0-9a-f-]{36}$/i.test(body?.userId ?? "") ||
    !["admin", "finance_manager", "analyst", "reviewer", "reader"].includes(
      body?.role,
    )
  )
    return NextResponse.json(
      { error: "Choose a member and role." },
      { status: 400 },
    );
  const { error } = await auth.supabase.rpc("change_workspace_member_role", {
    p_workspace_id: body.workspaceId,
    p_user_id: body.userId,
    p_role: body.role,
  });
  return error
    ? NextResponse.json(
        { error: "You do not have permission to make this role change." },
        { status: 403 },
      )
    : NextResponse.json({ ok: true });
}
