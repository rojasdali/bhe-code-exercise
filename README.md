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

## Future Engineering Extensions (If Scaled Beyond Assessment)

While the current architecture safely maximizes single-threaded execution within Node's strict V8 constraints, scaling this service to handle arbitrary planetary-scale indices or massive concurrent traffic would require transitioning to a distributed, multi-threaded systems architecture.

*   **CPU Parallelism via Worker Threads:** 
    Node.js is fundamentally single-threaded. To prevent massive prime calculations from blocking the Event Loop, the core algorithm should be offloaded to `worker_threads`. By combining this with a `SharedArrayBuffer`, multiple workers can compute different segments of the sieve concurrently without the massive CPU penalty of cross-thread memory serialization (the Structured Clone Algorithm).
*   **Memory Optimization & Custom BitSets:** 
    Currently, V8's hard limit on standard array lengths ($2^{27}$ elements) caps our `MAX_INDEX`. To safely store billions of primes in memory, the flat `number[]` cache must be refactored. The immediate solution is a `Float64Array` or a chunked 2D array matrix. Furthermore, the `Uint8Array` sieve engine could be compressed by 8x by implementing a true C-style BitSet over a `Uint32Array` using bitwise shifting, significantly increasing CPU cache coherency at the cost of instruction overhead.
*   **Algorithmic Refinement (Wheel Factorization):**
    The current segmented sieve steps by multiples of base primes. Implementing a highly optimized Wheel Factorization (e.g., Mod 30 wheel) would instantly eliminate 73% of composite numbers from being processed, accelerating the inner loop dramatically before the sieve even begins.
*   **Property-Based Testing (FastCheck):**
    To guarantee mathematical correctness at extreme scales, standard unit testing is insufficient. Implementing property-based fuzz testing via `fast-check` would blast the API with randomized, edge-case, and boundary indices to ensure the sieve never panics, leaks memory, or returns a false positive under chaotic execution paths.
*   **Rigorous Benchmarking Pipelines:**
    To accurately profile CPU cycles and memory allocations, tools like `mitata` or `Benchmark.js` should be integrated into the CI/CD pipeline. This ensures that any future PRs (like adding Wheel Factorization) are statistically verified to improve throughput rather than silently introducing V8 de-optimizations.
*   **Frontend Telemetry Visualization:**
    The current `/dash` endpoint returns raw JSON telemetry. To better visualize cache hit rates, engine latency, and V8 garbage collection spikes, this data could be piped into a React-based frontend dashboard using graphing libraries to monitor the algorithm's real-time performance against various traffic patterns.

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
