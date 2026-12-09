import { createHmac, timingSafeEqual } from "node:crypto";
export function verifyCoinGeckoWebhook(
  raw: string,
  headers: Headers,
  secret: string,
  now = Date.now(),
) {
  const stamp = headers.get("x-cg-timestamp") ?? "";
  const id = headers.get("x-cg-event-id") ?? "";
  const signature = headers.get("x-cg-signature") ?? "";
  if (
    !secret ||
    !/^\d{10}$/.test(stamp) ||
    !id ||
    id.length > 200 ||
    !/^[a-f0-9]{64}$/i.test(signature) ||
    Math.abs(now - Number(stamp) * 1000) > 300000
  )
    return false;
  const expected = createHmac("sha256", secret)
    .update(`${stamp}:${id}:${raw}`)
    .digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}
