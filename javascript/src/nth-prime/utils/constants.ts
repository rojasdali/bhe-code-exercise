/**
 * V8 Heap Guard:
 * Each prime stored in cachedPrimes takes ~8 bytes (V8 SMI tagging).
 * V8's default heap limit is ~4GB, but V8 enforces a hard cap on standard array 
 * lengths (often around 134,217,728 elements or 2^27). 
 * At 100M primes, we stay safely within the engine's hard-coded array limits.
 */
export const MAX_INDEX = 100_000_000;

/**
 * Maximum capacity for the telemetry request log circular buffer
 * to prevent memory leaks under sustained load.
 */
export const MAX_LOG_SIZE = 1000;
