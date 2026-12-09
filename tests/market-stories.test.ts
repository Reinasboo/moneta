import test from "node:test";
import assert from "node:assert/strict";
import {storiesFromPools} from "../src/lib/market-stories";
test("market stories preserve missing figures and do not invent a reason for price movement",()=>{
 const stories=storiesFromPools({data:[{attributes:{address:"pool",name:"TOKEN / SOL",reserve_in_usd:"1000",volume_usd:{h24:"2000"},price_change_percentage:{h24:"-5"}}}]},"2026-12-09T00:00:00Z");
 assert.match(stories[0].title,/fell 5.0%/);assert.match(stories[0].meaning,/relative to the pool size/);assert.equal(stories[0].token,null);
 const missing=storiesFromPools({data:[{attributes:{address:"pool",name:"TOKEN"}}]},"now")[0];assert.equal(missing.liquidityUsd,null);assert.equal(missing.change24h,null);assert.match(missing.summary,/unavailable/);
});
