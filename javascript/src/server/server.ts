import Fastify from "fastify";
import fastifyRateLimit from "@fastify/rate-limit";
import { nthPrime, isCached } from "../nth-prime/services/prime-service";
import { MAX_LOG_SIZE } from "../nth-prime/utils/constants";

export const server = Fastify({ logger: true });

/*
  Rate Limiting:
  Because the prime sieve is a synchronous, CPU-bound operation,
  a malicious user could spam the server with increasingly massive indices 
  (e.g., ?n=100M, ?n=101M, ?n=102M) to force constant cache recalculations.
  This would lock the main thread (synchronous starvation) and act as a DDOS.
  To prevent this, we enforce a strict rate limit on all incoming requests.
*/
server.register(fastifyRateLimit, {
  max: 10,
  timeWindow: "1 minute",
});

type RequestLogEntry = {
  index: number;
  prime: number;
  elapsedMs: number;
  cacheHit: boolean;
  timestamp: string;
};

export class CircularLogBuffer {
  private buffer: RequestLogEntry[];
  private index = 0;
  private isFull = false;

  constructor(private capacity: number) {
    if (capacity <= 0) {
      throw new Error("Capacity must be a positive integer");
    }
    this.buffer = new Array(capacity);
  }

  add(entry: RequestLogEntry) {
    this.buffer[this.index] = entry;
    this.index = (this.index + 1) % this.capacity;
    if (this.index === 0) this.isFull = true;
  }

  getEntries(): RequestLogEntry[] {
    if (!this.isFull) return this.buffer.slice(0, this.index);
    return [...this.buffer.slice(this.index), ...this.buffer.slice(0, this.index)];
  }
}

const requestLog = new CircularLogBuffer(MAX_LOG_SIZE);
let totalRequests = 0;
let cacheHits = 0;

server.after(() => {
  server.get("/nth-prime", (request, reply) => {
    const raw = (request.query as Record<string, string>).n;

    if (raw === undefined) {
      return reply.status(400).send({ error: "Missing query parameter: n" });
    }

    const index = Number(raw);

    if (!Number.isFinite(index)) {
      return reply.status(400).send({ error: "n must be a finite number" });
    }

    try {
      const cacheHit = isCached(index);
      const start = performance.now();
      const prime = nthPrime(index);
      const elapsedMs = Math.round((performance.now() - start) * 100) / 100;

      const entry: RequestLogEntry = {
        index,
        prime,
        elapsedMs,
        cacheHit,
        timestamp: new Date().toISOString(),
      };
      totalRequests++;
      if (cacheHit) cacheHits++;
      requestLog.add(entry);

      return reply.send({ index, prime, elapsedMs, cacheHit: entry.cacheHit });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      return reply.status(400).send({ error: message });
    }
  });

  server.get("/dash", (_request, reply) => {
    const cacheMisses = totalRequests - cacheHits;

    return reply.send({
      summary: {
        totalRequests,
        cacheHits,
        cacheMisses,
        hitRate:
          totalRequests > 0
            ? `${Math.round((cacheHits / totalRequests) * 100)}%`
            : "0%",
      },
      requests: requestLog.getEntries(),
    });
  });
});

const start = async (): Promise<void> => {
  const port = Number(process.env.PORT) || 3000;
  await server.listen({ port });
};

if (require.main === module) {
  start();
}
