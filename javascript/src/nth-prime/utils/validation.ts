/*
  V8 Heap Guard:
  Each prime stored in cachedPrimes takes ~8 bytes (V8 SMI tagging).
  V8's default heap limit is ~4GB, but V8 enforces a hard cap on standard array 
  lengths (often around 134,217,728 elements or 2^27). 
  At 100M primes, we stay safely within the engine's hard-coded array limits.
  
  To scale beyond this limit, possible solutions include:
  - Migrate cachedPrimes from number[] to a Chunked Array or Float64Array
  - Stream primes to disk and use memory-mapped I/O
  - Shard computation across Worker Threads with range-based caching
*/
export const MAX_INDEX = 100_000_000;

export function assertValidIndex(index: number): void {
  if (index < 0) throw new Error("index must be a non-negative integer");
  if (!Number.isInteger(index)) throw new Error("index must be an integer");
  if (index > MAX_INDEX)
    throw new Error(
      `index exceeds maximum supported value of ${MAX_INDEX.toLocaleString()}`,
    );
}
