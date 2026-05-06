/*
  V8 Heap Guard:
  Each prime stored in cachedPrimes takes ~8 bytes (V8 SMI tagging).
  V8's default heap limit is ~4GB. At 200M primes × 8 bytes = ~1.6GB,
  we stay safely within limits while still supporting massive lookups.

  To scale beyond this limit, possible solutions include:
  - Increase V8 heap via --max-old-space-size=8192 (quick fix, not sustainable)
  - Migrate cachedPrimes from number[] to a pre-allocated Uint32Array (halves memory)
  - Stream primes to disk and use memory-mapped I/O
  - Shard computation across Worker Threads with range-based caching
*/
export const MAX_INDEX = 200_000_000;

export function assertValidIndex(index: number): void {
  if (index < 0) throw new Error("index must be a non-negative integer");
  if (!Number.isInteger(index)) throw new Error("index must be an integer");
  if (index > MAX_INDEX)
    throw new Error(
      `index exceeds maximum supported value of ${MAX_INDEX.toLocaleString()}`,
    );
}
