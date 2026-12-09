import { NextResponse } from "next/server";
import { authorizeMonetaRequest } from "@/lib/auth/authorize-request";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store" };
const idPattern = /^[0-9a-f-]{36}$/i;

export async function GET(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized)
    return NextResponse.json(
      { error: auth.error },
      { status: auth.status, headers: noStore },
    );
  const workspaceId = new URL(request.url).searchParams.get("workspaceId");
  if (!workspaceId || !idPattern.test(workspaceId))
    return NextResponse.json(
      { error: "A valid workspaceId is required." },
      { status: 400, headers: noStore },
    );
  const { data, error } = await auth.supabase
    .from("market_alerts")
    .select("id,kind,target,threshold,direction,is_active,config,created_at")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });
  if (error)
    return NextResponse.json(
      { error: "Alerts could not be loaded." },
      { status: 503, headers: noStore },
    );
  return NextResponse.json(
    { data: data ?? [], asOf: new Date().toISOString() },
    { headers: noStore },
  );
}

export async function POST(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized)
    return NextResponse.json(
      { error: auth.error },
      { status: auth.status, headers: noStore },
    );
  const body = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  const workspaceId =
    typeof body?.workspaceId === "string" ? body.workspaceId : "";
  const kind = typeof body?.kind === "string" ? body.kind : "";
  const target = typeof body?.target === "string" ? body.target.trim() : "";
  if (
    !idPattern.test(workspaceId) ||
    ![
      "price",
      "percentage",
      "volume",
      "liquidity",
      "wallet_flow",
      "large_transaction",
      "market",
    ].includes(kind) ||
    !target ||
    target.length > 200
  )
    return NextResponse.json(
      { error: "Alert type, target and workspace are required." },
      { status: 400, headers: noStore },
    );
  if (
    !["price", "percentage", "volume"].includes(kind) ||
    typeof body?.threshold !== "number" ||
    !Number.isFinite(body.threshold) ||
    !["above", "below"].includes(String(body.direction))
  )
    return NextResponse.json(
      {
        error:
          "Choose price, percentage or volume, an above/below rule and a numeric threshold.",
      },
      { status: 400 },
    );
  const { data, error } = await auth.supabase
    .from("market_alerts")
    .insert({
      workspace_id: workspaceId,
      kind,
      target,
      threshold: typeof body?.threshold === "number" ? body.threshold : null,
      direction: typeof body?.direction === "string" ? body.direction : "any",
      config:
        body?.config && typeof body.config === "object" ? body.config : {},
      created_by: auth.userId,
    })
    .select("id,kind,target,threshold,direction,is_active,config,created_at")
    .single();
  if (error)
    return NextResponse.json(
      { error: "Alert could not be saved." },
      { status: 503, headers: noStore },
    );
  return NextResponse.json({ data }, { status: 201, headers: noStore });
}
export async function PATCH(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized)
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await request.json().catch(() => null);
  if (!idPattern.test(body?.id ?? "") || typeof body?.active !== "boolean")
    return NextResponse.json({ error: "Choose an alert." }, { status: 400 });
  const { data, error } = await auth.supabase
    .from("market_alerts")
    .update({ is_active: body.active })
    .eq("id", body.id)
    .select("id")
    .maybeSingle();
  return error || !data
    ? NextResponse.json(
        { error: "Alert could not be updated." },
        { status: 403 },
      )
    : NextResponse.json({ ok: true });
}
export async function DELETE(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized)
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!idPattern.test(id))
    return NextResponse.json({ error: "Choose an alert." }, { status: 400 });
  const { error } = await auth.supabase
    .from("market_alerts")
    .delete()
    .eq("id", id);
  return error
    ? NextResponse.json(
        { error: "Alert could not be deleted." },
        { status: 403 },
      )
    : NextResponse.json({ ok: true });
}
