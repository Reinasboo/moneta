import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { calculatePortfolioSnapshot } from "@/lib/financial-intelligence";

describe("portfolio snapshot", () => {
  it("sums valued holdings without hiding missing prices", () => {
    const result = calculatePortfolioSnapshot([
      { assetId: "solana", quantity: "2", price: { assetId: "solana", price: "100", currency: "USD", source: "fixture", observedAt: "2026-01-01T00:00:00Z" } },
      { assetId: "unknown", quantity: "5", price: null },
    ], "USD", "2026-01-02T00:00:00Z");
    assert.equal(result.status, "partial");
    assert.equal(result.totalValue, "200");
    assert.equal(result.holdings[1].status, "unavailable");
  });
});
