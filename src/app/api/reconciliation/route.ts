import { NextResponse } from "next/server";
import { authorizeMonetaRequest } from "@/lib/auth/authorize-request";
import {
  findTransferCandidates,
  type TransferMovement,
} from "@/lib/financial-intelligence";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store" };

function validMovement(value: unknown): value is TransferMovement {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return (
    [
      "eventId",
      "workspaceId",
      "walletId",
      "network",
      "assetId",
      "quantity",
      "occurredAt",
    ].every((key) => typeof item[key] === "string") &&
    (item.direction === "in" || item.direction === "out")
  );
}

export async function POST(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized)
    return NextResponse.json(
      { error: auth.error },
      { status: auth.status, headers: noStore },
    );
  const body = (await request.json().catch(() => null)) as {
    movements?: unknown;
    windowMinutes?: unknown;
  } | null;
  const movements = Array.isArray(body?.movements) ? body.movements : [];
  if (
    !movements.length ||
    movements.length > 1000 ||
    !movements.every(validMovement)
  )
    return NextResponse.json(
      { error: "Provide up to 1,000 valid wallet movements." },
      { status: 400, headers: noStore },
    );
  const workspaceIds = new Set(movements.map((item) => item.workspaceId));
  if (workspaceIds.size !== 1)
    return NextResponse.json(
      { error: "Reconciliation is scoped to one workspace." },
      { status: 400, headers: noStore },
    );
  const workspaceId = movements[0].workspaceId;
  const { data: membership } = await auth.supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", auth.userId)
    .maybeSingle();
  if (!membership)
    return NextResponse.json(
      { error: "Workspace access denied." },
      { status: 403 },
    );
  const { data: wallets, error: walletError } = await auth.supabase
    .from("wallets")
    .select("id")
    .eq("workspace_id", workspaceId);
  if (
    walletError ||
    movements.some(
      (movement) => !wallets?.some((wallet) => wallet.id === movement.walletId),
    )
  )
    return NextResponse.json(
      { error: "Every movement must belong to this workspace." },
      { status: 403 },
    );
  const windowMinutes =
    typeof body?.windowMinutes === "number" &&
    Number.isFinite(body.windowMinutes)
      ? body.windowMinutes
      : 30;
  if (windowMinutes < 0 || windowMinutes > 24 * 60)
    return NextResponse.json(
      { error: "The matching window must be between 0 and 1,440 minutes." },
      { status: 400, headers: noStore },
    );
  try {
    const candidates = findTransferCandidates(
      movements,
      windowMinutes * 60_000,
    );
    return NextResponse.json(
      {
        data: candidates,
        methodology:
          "same workspace, different wallets, same network/asset/quantity, opposite direction, bounded time window",
        status: "suggestions",
        asOf: new Date().toISOString(),
      },
      { headers: noStore },
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Movements could not be matched.",
      },
      { status: 400, headers: noStore },
    );
  }
}
