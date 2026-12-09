import { NextResponse } from "next/server";
import { authorizeMonetaRequest } from "@/lib/auth/authorize-request";
export const runtime = "nodejs";
export async function POST(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized)
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await request.json().catch(() => null);
  if (
    !/^[0-9a-f-]{36}$/i.test(body?.eventId ?? "") ||
    ![
      "income",
      "expense",
      "internal_transfer",
      "trade",
      "fee",
      "reward",
      "airdrop",
      "liquidity",
      "nft",
      "unclassified",
    ].includes(body?.classification) ||
    typeof body?.reason !== "string" ||
    !body.reason.trim() ||
    body.reason.length > 2000
  )
    return NextResponse.json(
      { error: "Choose a category and explain the change." },
      { status: 400 },
    );
  const { error } = await auth.supabase.rpc("review_financial_event", {
    p_event_id: body.eventId,
    p_classification: body.classification,
    p_reason: body.reason.trim(),
  });
  return error
    ? NextResponse.json(
        {
          error: "This event cannot be reviewed with your current permissions.",
        },
        { status: 403 },
      )
    : NextResponse.json({ ok: true });
}
