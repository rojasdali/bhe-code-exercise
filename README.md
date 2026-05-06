# Nth Prime Microservice

## Problem Summary
The objective is to expose an HTTP API capable of finding the $N^{th}$ prime number dynamically and efficiently. Given the massive mathematical scale involved, the service must balance raw CPU computation time with Node.js V8 memory constraints, while caching previous calculations to instantly resolve subsequent requests.

## Research & Engineering Journey

When I first approached this problem, my immediate instinct was to treat it like a dynamic programming or bottom-up sequence generation problem, similar to calculating the $N^{th}$ Fibonacci number. I initially explored paths that involved iteratively generating primes one-by-one without strict mathematical bounds. 

However, as I dove deeper into the mathematics and the specific architectural constraints of JavaScript, my approach evolved dramatically. Here are the core realizations that shaped the final implementation:

*   **The V8 Heap Ceiling:** I quickly realized that the scale of the problem requires massive memory allocations. Attempting to allocate an array of 200 million booleans instantly crashes the Node.js V8 engine (`FATAL ERROR: JavaScript heap out of memory`). This forced a pivot to mathematically bounded Typed Arrays (`Uint8Array`) and ultimately a Segmented Sieve to keep the memory footprint flat.
*   **The V8 Array Length Limit:** During stress-testing the `MAX_INDEX` boundary at 200,000,000, the server crashed with a `RangeError: Invalid array length`. We discovered that V8 enforces a hard-coded maximum capacity for standard contiguous arrays at exactly 134,217,728 elements ($2^{27}$). Because of this immutable engine limit, the API enforces a strict `MAX_INDEX` guard of 100,000,000. To support indices beyond 100M in the future, the `cachedPrimes` storage must be migrated from a standard `number[]` to chunked sub-arrays or a `Float64Array`.
*   **The JavaScript Bitset Challenge:** In systems languages like Go or Rust, you would optimize a sieve using true bitsets (1 bit per number), shrinking the memory profile by 8x. JavaScript lacks native bit-addressing. While it is possible to build a custom bitset using a `Uint32Array` and bitwise shifts, the CPU overhead of doing software-level bit extraction inside a massive tight loop negated the memory benefits for this specific problem size.
*   **The Event Loop & Rate Limiting:** Node.js runs on a single-threaded Event Loop. Calculating massive primes is a heavily CPU-bound task. I explored using `worker_threads` and `SharedArrayBuffer` to calculate segments concurrently, but the orchestration complexity is high. Instead, I opted for a highly optimized, synchronous Segmented Sieve. Because a massive sieve briefly blocks the thread, I had to architect two defense mechanisms: the `MAX_INDEX` boundary to cap the absolute maximum execution time, and **Fastify HTTP rate-limiting**. This prevents malicious actors from requesting `?n=100000000` repeatedly, which would act as a synchronous Denial of Service (DoS) attack.
*   **The Ideal Caching Solution:** A naive caching solution would save the entire massive boolean array in memory across requests. I realized this was incredibly wasteful. The ideal caching solution separates the *engine* (the Segmented Sieve) from the *state* (the actual prime numbers). The app only permanently stores the verified prime numbers inside a dense array, allowing subsequent lookups to be instant $O(1)$, while allowing the V8 Garbage Collector to clean up the sieve chunk arrays immediately after each run.

## Approach Overview

*   **Rosser Bound (`estimateUpperBound`)**: We use Rosser's Theorem mathematically estimate exactly how large our sieve needs to be for a given $N^{th}$ prime. This prevents generating unnecessary primes and eliminates infinite loops.
*   **Segmented Sieve**: The core algorithm is an optimized Segmented Sieve of Eratosthenes. It computes primes in localized segments rather than a monolithic array, ensuring CPU cache localization and avoiding memory fragmentation.
*   **`Uint8Array` Memory Optimization**: For sieve marking (boolean flags), we use typed `Uint8Array` allocations. This guarantees exactly 1 byte per number, fitting massive sieves within the default V8 heap without triggering out-of-memory fatal crashes.
*   **Caching Strategy**: Primes are saved to a dynamic in-memory array (`cachedPrimes`). If $N$ is smaller than the cache length, the lookup is a true $O(1)$ constant time array index. If $N$ is larger, the sieve resumes from the existing upper bound and only calculates the deficit.
*   **Concurrency Handling**: Because Node.js is single-threaded, we utilize a synchronous execution path for the sieve. This naturally serializes concurrent requests, forcing subsequent requests for the same bounds to wait, protecting the cache from race conditions. Malicious flooding (requesting increasingly massive indices to lock the event loop) is actively blocked using Fastify's HTTP rate limiting.

## Tradeoffs

*   **Why not a full Bitset?**
    Storing sieve flags using a true bitset (1 bit per number) would reduce memory usage by an additional 8x. However, standard JavaScript arrays lack native bit addressing. Managing bitwise operations in software introduces significant CPU overhead. `Uint8Array` provides the optimal balance: memory-compact and natively fast to write.

## How to Run & Test

> [!IMPORTANT]  
> All commands below must be executed from inside the `javascript/` directory.

### 1. Installation
Ensure you have Node.js installed (v18+ recommended). Then navigate to the project folder and install all dependencies:
```bash
cd javascript
npm install
```

### 2. Development Server
Starts the Fastify API server locally on port 3000:
```bash
npm start
```

### 3. Testing Suite
Run the 62 passing Jest tests covering mathematical bounds, cache state, and HTTP routing:
```bash
npm run test

# Or run tests in watch mode:
npm run test:watch
```

**API Usage:**
```bash
# Fetch the 100th prime
curl http://localhost:3000/nth-prime?n=100

# View telemetry, request logs, and cache hit rates
curl http://localhost:3000/dash
```

## Resources & Reading

To see the research, documentation, and mathematical theorems I reviewed while designing this system, please see my [Resources & Reading Document](javascript/resources.md).
