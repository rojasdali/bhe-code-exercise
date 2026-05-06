import { nthPrime } from "./prime-service";

describe("nthPrime", () => {
  describe("Positive Scenarios", () => {
    test("0th prime is 2", () => {
      expect(nthPrime(0)).toBe(2);
    });

    test("19th prime is 71", () => {
      expect(nthPrime(19)).toBe(71);
    });

    test("99th prime is 541", () => {
      expect(nthPrime(99)).toBe(541);
    });

    test("500th prime is 3581", () => {
      expect(nthPrime(500)).toBe(3_581);
    });

    test("986th prime is 7793", () => {
      expect(nthPrime(986)).toBe(7_793);
    });

    test("2000th prime is 17393", () => {
      expect(nthPrime(2_000)).toBe(17_393);
    });

    test("1000000th prime is 15485867", () => {
      expect(nthPrime(1_000_000)).toBe(15_485_867);
    });

    test("10000000th prime is 179424691", () => {
      expect(nthPrime(10_000_000)).toBe(179_424_691);
    });

    // Fun challenge: This works perfectly but takes ~33 seconds to run.
    // Commented out to keep the test suite running fast (<2s total).
    // test("100000000th prime is 2038074751", () => {
    //   expect(nthPrime(100_000_000)).toBe(2_038_074_751);
    // });
  });

  describe("Negative Scenarios", () => {
    test("throws for negative numbers", () => {
      expect(() => nthPrime(-1)).toThrow(
        "index must be a non-negative integer",
      );
    });

    test("throws for non-integers", () => {
      expect(() => nthPrime(1.5)).toThrow("index must be an integer");
    });
  });

  describe("Caching", () => {
    describe("Positive Scenarios", () => {
      test("subsequent calls within cached range return instantly", () => {
        nthPrime(1_000);
        const start = Date.now();
        const result = nthPrime(500);
        const elapsed = Date.now() - start;

        expect(result).toBe(3_581);
        expect(elapsed).toBeLessThan(5);
      });

      test("cache expands when a larger index is requested", () => {
        const small = nthPrime(10);
        const large = nthPrime(1_000);

        expect(small).toBe(31);
        expect(large).toBe(7_927);
      });

      test("results remain consistent across repeated calls", () => {
        const first = nthPrime(99);
        const second = nthPrime(99);

        expect(first).toBe(second);
        expect(first).toBe(541);
      });
    });

    describe("Negative Scenarios", () => {
      test("invalid input does not corrupt the cache", () => {
        nthPrime(100);
        expect(() => nthPrime(-1)).toThrow();
        expect(nthPrime(50)).toBe(233);
      });

      test("cache remains valid after a failed expansion attempt", () => {
        nthPrime(100);
        expect(() => nthPrime(1.5)).toThrow();
        expect(nthPrime(100)).toBe(547);
      });
    });
  });
});
