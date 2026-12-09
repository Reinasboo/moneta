import { NextResponse } from "next/server";
import { getMarketStories } from "@/lib/market-stories";
import { storiesFromPools } from "@/lib/market-stories";
import { getPlatformCapability } from "@/lib/coingecko-platform";
import { isSolanaPublicKey } from "@/lib/solana";
export async function GET(request: Request) {
  const pool = new URL(request.url).searchParams.get("pool");
  if(pool && !isSolanaPublicKey(pool)) return NextResponse.json({error:"Choose a valid Solana pool."},{status:400});
  try {
    const data = pool ? await getPlatformCapability("pool-details", { network:"solana", address:pool }).then((p)=>storiesFromPools({data:[(p as {data:unknown}).data]},new Date().toISOString())) : await getMarketStories();
    return NextResponse.json({ data }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=300" } }); }
  catch { return NextResponse.json({ error: "The market brief is unavailable. Please try again shortly." }, { status: 503 }); }
}
