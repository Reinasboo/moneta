const base58Alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

export function isSolanaPublicKey(value: string) {
  if (value.length < 32 || value.length > 44) return false;

  let decoded = BigInt(0);
  for (const character of value) {
    const digit = base58Alphabet.indexOf(character);
    if (digit < 0) return false;
    decoded = decoded * BigInt(58) + BigInt(digit);
  }

  const leadingZeroes = value.match(/^1*/)?.[0].length ?? 0;
  const decodedBytes =
    decoded === BigInt(0) ? 0 : Math.ceil(decoded.toString(2).length / 8);
  return leadingZeroes + decodedBytes === 32;
}
