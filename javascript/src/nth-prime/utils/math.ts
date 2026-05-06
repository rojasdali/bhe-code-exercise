import { assertValidIndex } from "./validation";

// Known primes for index < 6 where Rosser's theorem underestimates.
const SMALL_PRIMES = [2, 3, 5, 7, 11, 13] as const;

// Rosser's theorem guarantees an upper bound, not just an approximate like Prime Number Theorem
export function estimateUpperBound(index: number): number {
  assertValidIndex(index);

  if (index < SMALL_PRIMES.length) return SMALL_PRIMES[index];

  // Rosser's theorem (1-indexed), so shift index by 1
  const m = index + 1;
  const logM = Math.log(m);
  const logLogM = Math.log(logM);

  return Math.ceil(m * (logM + logLogM));
}
