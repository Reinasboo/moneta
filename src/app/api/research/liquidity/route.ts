import { NextResponse } from "next/server";
import { getPlatformCapability } from "@/lib/coingecko-platform";
import { storiesFromPools } from "@/lib/market-stories";
import { isSolanaPublicKey } from "@/lib/solana";
export async function GET(request:Request){
 const token=new URL(request.url).searchParams.get("token")??"";
 const pool=new URL(request.url).searchParams.get("pool");
 if(!isSolanaPublicKey(token))return NextResponse.json({error:"Choose a valid Solana token."},{status:400});
 if(pool&&!isSolanaPublicKey(pool))return NextResponse.json({error:"Choose a valid Solana pool."},{status:400});
 try{const payload=await getPlatformCapability("token-pools",{network:"solana",address:token});
 const pools=storiesFromPools(payload,new Date().toISOString());
 const known=pools.filter(p=>p.liquidityUsd!==null);const total=known.reduce((a,p)=>a+p.liquidityUsd!,0);
 const largest=[...known].sort((a,b)=>b.liquidityUsd!-a.liquidityUsd!)[0];
 let prices:Array<{timestamp:number;value:number}>=[];
 if(pool){try{const chart=await getPlatformCapability("pool-ohlcv",{network:"solana",address:pool,timeframe:"day"}) as {data?:{attributes?:{ohlcv_list?:number[][]}}};prices=(chart.data?.attributes?.ohlcv_list??[]).filter(row=>row.length>=5&&Number.isFinite(row[0])&&Number.isFinite(row[4])).map(row=>({timestamp:row[0]*1000,value:row[4]})).sort((a,b)=>a.timestamp-b.timestamp);}catch{/* Price history is separate from the pool comparison. */}}
 return NextResponse.json({data:{pools,prices,totalLiquidityUsd:known.length?total:null,largestShare:total&&largest?largest.liquidityUsd!/total:null,explanation:!known.length?"The source did not return priced pool liquidity.":known.length===1?"Only one priced pool is in this sample. Explore other markets before drawing a conclusion.":`${known.length} priced pools are in this sample. The largest holds ${Math.round(largest.liquidityUsd!/total*100)}% of their reported liquidity.`,observedAt:new Date().toISOString()}},{headers:{"Cache-Control":"public, s-maxage=300"}});
 }catch{return NextResponse.json({error:"Liquidity research is temporarily unavailable."},{status:503});}
}
