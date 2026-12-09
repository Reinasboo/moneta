import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { processNextWalletImport } from "@/lib/wallet-ingestion";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
export const runtime = "nodejs";
export const maxDuration = 60;
export async function GET(request: Request) {
  const expected = process.env.CRON_SECRET?.trim();
  const supplied = request.headers
    .get("authorization")
    ?.replace(/^Bearer /, "");
  if (
    !expected ||
    !supplied ||
    Buffer.byteLength(expected) !== Buffer.byteLength(supplied) ||
    !timingSafeEqual(Buffer.from(expected), Buffer.from(supplied))
  )
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const db = createSupabaseServiceClient();
    const { error } = await db.rpc("schedule_wallet_refreshes");
    if (error) throw error;
    const started = Date.now();
    const results = [];
    while (results.length < 5 && Date.now() - started < 40000) {
      const result = await processNextWalletImport();
      results.push(result);
      if (!result.processed) break;
    }
    return NextResponse.json({ results });
  } catch {
    return NextResponse.json(
      { error: "Import processing is unavailable." },
      { status: 503 },
    );
  }
}
