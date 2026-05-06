import { sieve } from "./sieve";

describe("sieve", () => {
  describe("Positive Scenarios", () => {
    test("returns correct primes up to 30", () => {
      expect(sieve(30)).toEqual([2, 3, 5, 7, 11, 13, 17, 19, 23, 29]);
    });

    test("returns [2] for upperBound of 2", () => {
      expect(sieve(2)).toEqual([2]);
    });

    test("returns [2, 3] for upperBound of 3", () => {
      expect(sieve(3)).toEqual([2, 3]);
    });

    test("includes the upper bound itself when it is prime", () => {
      expect(sieve(7)).toContain(7);
      expect(sieve(29)).toContain(29);
    });

    test("returns 25 primes up to 100", () => {
      expect(sieve(100)).toHaveLength(25);
    });

    test("returns 168 primes up to 1000", () => {
      expect(sieve(1_000)).toHaveLength(168);
    });

    test("returns correct primes across segment boundaries", () => {
      // 65536 forces multiple segments (SEGMENT_SIZE = 32768)
      const primes = sieve(70_000);
      expect(primes[0]).toBe(2);
      expect(primes).toContain(65_521); // largest prime < 65536
      expect(primes).toContain(65_537); // prime just past segment boundary
    });

    test("handles large sieve correctly (1M)", () => {
      const primes = sieve(1_000_000);
      expect(primes).toHaveLength(78_498);
      expect(primes[primes.length - 1]).toBe(999_983);
    });
  });

  describe("Negative Scenarios", () => {
    test("returns empty array for upperBound of 0", () => {
      expect(sieve(0)).toEqual([]);
    });

    test("returns empty array for upperBound of 1", () => {
      expect(sieve(1)).toEqual([]);
    });

    test("returns empty array for negative upper bound", () => {
      expect(sieve(-10)).toEqual([]);
      expect(sieve(-1)).toEqual([]);
    });

    test("throws for non-integer values", () => {
      expect(() => sieve(10.5)).toThrow("upperBound must be an integer");
      expect(() => sieve(Math.PI)).toThrow("upperBound must be an integer");
    });

    test("throws for NaN", () => {
      expect(() => sieve(NaN)).toThrow("upperBound must be a finite number");
    });

    test("throws for Infinity", () => {
      expect(() => sieve(Infinity)).toThrow("upperBound must be a finite number");
      expect(() => sieve(-Infinity)).toThrow("upperBound must be a finite number");
    });

    test("does not include composite numbers in results", () => {
      const primes = sieve(20);
      const composites = [4, 6, 8, 9, 10, 12, 14, 15, 16, 18, 20];
      for (const c of composites) expect(primes).not.toContain(c);
    });

    test("excludes the upper bound when it is composite", () => {
      expect(sieve(4)).not.toContain(4);
      expect(sieve(100)).not.toContain(100);
    });
  });
});
