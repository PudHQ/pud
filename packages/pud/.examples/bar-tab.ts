export function quoteLine(item: bigint, quantity: bigint): bigint {
  if (quantity <= 0n) return 0n;
  if (item === 1n) return quantity * 600n;
  if (item === 2n) return quantity * 400n;
  return 0n;
}
