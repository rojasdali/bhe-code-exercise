import { server, CircularLogBuffer } from "./server";
import { MAX_INDEX } from "../nth-prime/utils/constants";

describe("CircularLogBuffer", () => {
  describe("Positive Scenarios", () => {
    test("maintains items up to capacity", () => {
      const buffer = new CircularLogBuffer(3);
      buffer.add({ index: 1 } as any);
      buffer.add({ index: 2 } as any);
      
      expect(buffer.getEntries()).toHaveLength(2);
      expect(buffer.getEntries()[0].index).toBe(1);
    });

    test("evicts oldest items when capacity is exceeded", () => {
      const buffer = new CircularLogBuffer(3);
      buffer.add({ index: 1 } as any);
      buffer.add({ index: 2 } as any);
      buffer.add({ index: 3 } as any);
      buffer.add({ index: 4 } as any); // Should evict 1
      
      const entries = buffer.getEntries();
      expect(entries).toHaveLength(3);
      expect(entries[0].index).toBe(2);
      expect(entries[2].index).toBe(4);
    });

    test("returns an empty array when no items are added", () => {
      const buffer = new CircularLogBuffer(3);
      expect(buffer.getEntries()).toHaveLength(0);
    });
  });

  describe("Negative Scenarios", () => {
    test("throws an error when initialized with a negative capacity", () => {
      expect(() => new CircularLogBuffer(-5)).toThrow("Capacity must be a positive integer");
    });

    test("throws an error when initialized with zero capacity", () => {
      expect(() => new CircularLogBuffer(0)).toThrow("Capacity must be a positive integer");
    });
  });
});

describe("Fastify Server API", () => {
  beforeAll(async () => {
    await server.ready();
  });

  afterAll(async () => {
    await server.close();
  });

  describe("GET /nth-prime", () => {
    describe("Positive Scenarios", () => {
      test("returns 200 and the correct prime for a valid index", async () => {
        const response = await server.inject({
          method: "GET",
          url: "/nth-prime?n=19",
        });

        expect(response.statusCode).toBe(200);
        const payload = JSON.parse(response.payload);
        expect(payload.index).toBe(19);
        expect(payload.prime).toBe(71);
        expect(typeof payload.elapsedMs).toBe("number");
        expect(typeof payload.cacheHit).toBe("boolean");
      });

      test("cacheHit is correctly determined across multiple requests", async () => {
        // First request: Cold cache miss
        const coldResponse = await server.inject({
          method: "GET",
          url: "/nth-prime?n=50",
        });
        expect(JSON.parse(coldResponse.payload).cacheHit).toBe(false);

        // Second request: Warm cache hit
        const warmResponse = await server.inject({
          method: "GET",
          url: "/nth-prime?n=50",
        });
        expect(JSON.parse(warmResponse.payload).cacheHit).toBe(true);
      });
    });

    describe("Negative Scenarios", () => {
      test("returns 400 when query parameter n is missing", async () => {
        const response = await server.inject({
          method: "GET",
          url: "/nth-prime",
        });

        expect(response.statusCode).toBe(400);
        expect(JSON.parse(response.payload)).toEqual({
          error: "Missing query parameter: n",
        });
      });

      test("returns 400 when n is a negative number", async () => {
        const response = await server.inject({
          method: "GET",
          url: "/nth-prime?n=-1",
        });

        expect(response.statusCode).toBe(400);
        expect(JSON.parse(response.payload)).toEqual({
          error: "index must be a non-negative integer",
        });
      });

      test("returns 400 when n is a decimal number", async () => {
        const response = await server.inject({
          method: "GET",
          url: "/nth-prime?n=1.5",
        });

        expect(response.statusCode).toBe(400);
        expect(JSON.parse(response.payload)).toEqual({
          error: "index must be an integer",
        });
      });

      test("returns 400 when n exceeds MAX_INDEX", async () => {
        const response = await server.inject({
          method: "GET",
          url: "/nth-prime?n=999999999",
        });

        expect(response.statusCode).toBe(400);
        expect(JSON.parse(response.payload)).toEqual({
          error: `index exceeds maximum supported value of ${MAX_INDEX.toLocaleString()}`,
        });
      });
    });
  });

  describe("GET /dash", () => {
    describe("Positive Scenarios", () => {
      test("returns 200 and a JSON summary of requests", async () => {
        // Ensure there is at least one request logged
        await server.inject({ method: "GET", url: "/nth-prime?n=0" });

        const response = await server.inject({
          method: "GET",
          url: "/dash",
        });

        expect(response.statusCode).toBe(200);
        const payload = JSON.parse(response.payload);
        
        expect(payload).toHaveProperty("summary");
        expect(payload.summary).toHaveProperty("totalRequests");
        expect(payload.summary.totalRequests).toBeGreaterThan(0);
        expect(payload).toHaveProperty("requests");
        expect(Array.isArray(payload.requests)).toBe(true);
      });
    });

    describe("Negative Scenarios", () => {
      test("returns 404 when accessed with an unsupported method (e.g., POST)", async () => {
        const response = await server.inject({
          method: "POST",
          url: "/dash",
        });

        expect(response.statusCode).toBe(404);
        expect(JSON.parse(response.payload)).toHaveProperty("error", "Not Found");
      });
    });
  });

  describe("Rate Limiting", () => {
    const rateLimitIp = "192.168.1.101"; // Distinct IP for rate limiting tests

    describe("Positive Scenarios", () => {
      test("allows requests under the rate limit", async () => {
        // Fire 10 allowed requests
        for (let i = 0; i < 10; i++) {
          const response = await server.inject({
            method: "GET",
            url: "/nth-prime?n=5",
            remoteAddress: rateLimitIp,
          });
          expect(response.statusCode).toBe(200);
        }
      });
    });

    describe("Negative Scenarios", () => {
      test("returns 429 Too Many Requests when the limit (10/min) is exceeded", async () => {
        // The 11th request should be blocked (limit is 10)
        const blockedResponse = await server.inject({
          method: "GET",
          url: "/nth-prime?n=5",
          remoteAddress: rateLimitIp,
        });

        expect(blockedResponse.statusCode).toBe(429);
        expect(JSON.parse(blockedResponse.payload)).toHaveProperty("error", "Too Many Requests");
      });
    });
  });
});
