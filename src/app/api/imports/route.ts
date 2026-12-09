import { NextResponse, after } from "next/server";
import { processNextWalletImport } from "@/lib/wallet-ingestion";
import { authorizeMonetaRequest } from "@/lib/auth/authorize-request";
export const runtime = "nodejs";
export const maxDuration = 60;
export async function POST(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized)
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await request.json().catch(() => null);
  if (!/^[0-9a-f-]{36}$/i.test(body?.walletId ?? ""))
    return NextResponse.json({ error: "Choose a wallet." }, { status: 400 });
  const { data, error } = await auth.supabase.rpc("enqueue_wallet_import", {
    p_wallet_id: body.walletId,
  });
  if (!error)
    after(async () => {
      await processNextWalletImport();
    });
  return error
    ? NextResponse.json(
        { error: "You do not have permission to import this wallet." },
        { status: 403 },
      )
    : NextResponse.json({ jobId: data, status: "queued" }, { status: 202 });
}
