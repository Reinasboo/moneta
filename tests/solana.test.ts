import assert from "node:assert/strict";
import test from "node:test";
import { isSolanaPublicKey } from "../src/lib/solana";

test("Solana public-key validation checks Base58 and decoded length", () => {
  assert.equal(isSolanaPublicKey("11111111111111111111111111111111"), true);
  assert.equal(isSolanaPublicKey("not-a-solana-address"), false);
  assert.equal(isSolanaPublicKey("1".repeat(31)), false);
  assert.equal(isSolanaPublicKey("1".repeat(45)), false);
});
