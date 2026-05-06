import { estimateUpperBound } from "../utils/math";
import { assertValidIndex } from "../utils/validation";
import { sieve } from "../core/sieve";

/*
  Caching Strategy:
  The service maintains an internal cache of all previously computed primes.
  When a request comes in for the Nth prime and the index exceeds the cache, we use
  Rosser's theorem to calculate a safe upper bound, run the sieve up to that
  bound, and replace the cache with the new, larger result. Subsequent calls
  for any index within the cached range are O(1) array lookups.

  Concurrency:
  Because Node.js is single-threaded, synchronous calls are naturally serialized.
  Only one caller can execute the sieve at a time, and once it completes, the cache
  is warm for all subsequent callers. No locking or async coordination is needed.

  If this service were exposed behind an HTTP server where blocking the event loop
  is unacceptable, the sieve should be offloaded to a Worker Thread. The in-flight
  Promise pattern (await a shared expansion Promise) would then become necessary
  to coalesce concurrent requests while the Worker computes.
*/

class PrimeService {
  private cachedPrimes: number[] = [];
  private lastUpperBound = 0;

  isCached(index: number): boolean {
    return index < this.cachedPrimes.length;
  }

  getNthPrime(index: number): number {
    assertValidIndex(index);

    if (index >= this.cachedPrimes.length) {
      const upperBound = Math.max(
        estimateUpperBound(index),
        this.lastUpperBound + 1,
      );
      this.cachedPrimes = sieve(upperBound);
      this.lastUpperBound = upperBound;
    }

    return this.cachedPrimes[index];
  }
}

// Singleton instance for the module
const primeService = new PrimeService();

// Public API
export function nthPrime(index: number): number {
  return primeService.getNthPrime(index);
}

export function isCached(index: number): boolean {
  return primeService.isCached(index);
}
