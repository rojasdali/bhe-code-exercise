// Known primes for n < 6 where Rosser's theorem underestimates.
const SMALL_PRIMES = [2, 3, 5, 7, 11, 13] as const;

// Rosser's theorem guarantees an upper bound, not just an approximate like Prime Number Theorem
export function estimateUpperBound(n: number): number {
  if (n < 0) throw new Error("n must be a non-negative integer");
  if (!Number.isInteger(n)) throw new Error("n must be an integer");

  if (n < SMALL_PRIMES.length) return SMALL_PRIMES[n];

  // Rosser's theorem (1-indexed), so shift n by 1
  const m = n + 1;
  const logM = Math.log(m);
  const logLogM = Math.log(logM);

  return Math.ceil(m * (logM + logLogM));
}
