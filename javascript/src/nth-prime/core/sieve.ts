/* 
Segmented Sieve of Eratosthenes
Time Complexity: O(N log log N)
Space Complexity: O(√N)

Optimizations vs Standard Flat Sieve:
1. O(√N) Space: A flat sieve requires O(N) memory, which causes page faults and out-of-memory crashes
    for large N (e.g. 10^9). This segmented approach only needs memory for √N primes plus a fixed 32KB buffer.
2. Cache Locality: The 32KB segment size is chosen to fit entirely within a standard CPU L1 Data Cache.
    This reduces memory access latency by ~100x compared to accessing main RAM (O(N) cache misses in a flat sieve).
3. Odd-only Indexing: Halves the memory requirement by mapping index `i` to number `2*i + 3`.
*/

const SEGMENT_SIZE = 32_768;

// Space: O(√N) - generates base primes up to √upperBound
function sieveSmall(sqrtLimit: number): number[] {
  const arraySize = (sqrtLimit - 1) >>> 1;
  const isComposite = new Uint8Array(arraySize + 1);
  const basePrimes: number[] = [];

  for (let i = 0; i <= arraySize; i++) {
    if (isComposite[i]) continue;

    const currentPrime = 2 * i + 3;
    basePrimes.push(currentPrime);

    // Bitwise `>>> 1` acts as a highly optimized integer division by 2, avoiding float math
    const firstMultipleIndex = (currentPrime * currentPrime - 3) >>> 1;
    for (let j = firstMultipleIndex; j <= arraySize; j += currentPrime) {
      isComposite[j] = 1;
    }
  }

  return basePrimes;
}

export function sieve(upperBound: number): number[] {
  if (!Number.isFinite(upperBound))
    throw new Error("upperBound must be a finite number");
  if (!Number.isInteger(upperBound))
    throw new Error("upperBound must be an integer");

  if (upperBound < 2) return [];
  if (upperBound < 3) return [2];

  const basePrimes = sieveSmall(Math.floor(Math.sqrt(upperBound)));
  
  // Future Optimization: If memory exceeds V8 limits (e.g. >100M primes), this can
  // be migrated from a dynamic number[] to a pre-allocated Uint32Array. We keep it as
  // number[] for now to utilize standard .push() simplicity, and V8 already optimizes
  // integer-only arrays as Small Integers (SMIs) internally.
  const allPrimes: number[] = [2];

  for (
    let segmentStartValue = 3;
    segmentStartValue <= upperBound;
    segmentStartValue += SEGMENT_SIZE * 2
  ) {
    const segmentEndValue = Math.min(
      segmentStartValue + SEGMENT_SIZE * 2,
      upperBound + 1,
    );

    // O(1) Space allocation per segment. Uint8Array avoids the memory overhead of JS arrays/booleans.
    const segmentIsComposite = new Uint8Array(SEGMENT_SIZE);

    for (const basePrime of basePrimes) {
      let firstMultipleInSegment = Math.max(
        basePrime * basePrime,
        Math.ceil(segmentStartValue / basePrime) * basePrime,
      );

      if (firstMultipleInSegment % 2 === 0) firstMultipleInSegment += basePrime;

      for (
        let j = firstMultipleInSegment;
        j < segmentEndValue;
        j += 2 * basePrime
      ) {
        segmentIsComposite[(j - segmentStartValue) >>> 1] = 1;
      }
    }

    for (let j = segmentStartValue; j < segmentEndValue; j += 2) {
      if (!segmentIsComposite[(j - segmentStartValue) >>> 1]) {
        allPrimes.push(j);
      }
    }
  }

  return allPrimes;
}
