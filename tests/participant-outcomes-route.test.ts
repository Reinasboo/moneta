import assert from "node:assert/strict";
import test from "node:test";
import { GET } from "../src/app/api/research/outcomes/route";

const address = (last: string) => `${"1".repeat(31)}${last}`;

for (const failOlder of [false, true]) {
  test(`outcomes loads bounded history and preserves its cursor (failure=${failOlder})`, async t => {
    let tradeRequests = 0;
    t.mock.method(globalThis, "fetch", async (input: string | URL | Request) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith(`/pools/${address("2")}`)) return Response.json({ data: {
        attributes: { name: "TEST / SOL" },
        relationships: { base_token: { data: { id: `solana_${address("3")}` } } },
      } });
      if (url.pathname.includes("/ohlcv/")) return Response.json({ data: { attributes: { ohlcv_list: [] } } });
      tradeRequests += 1;
      if (failOlder && tradeRequests > 1) return Response.json({}, { status: 429 });
      return Response.json({ data: [{ type: "trade", id: String(tradeRequests), attributes: {} }], meta: { next_cursor: `page-${tradeRequests}` } });
    });
    const response = await GET(new Request(`http://localhost/api/research/outcomes?pool=${address("2")}`));
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.rawTradeRows.length, failOlder ? 1 : 4);
    assert.equal(body.nextCursor, failOlder ? "page-1" : "page-4");
    assert.equal(tradeRequests, failOlder ? 2 : 4);
  });
}
