export function assertValidIndex(index: number): void {
  if (index < 0) throw new Error("index must be a non-negative integer");
  if (!Number.isInteger(index)) throw new Error("index must be an integer");
}
