import { server } from "./server";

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
          error: "index exceeds maximum supported value of 100,000,000",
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
