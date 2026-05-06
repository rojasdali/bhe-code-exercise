import { estimateUpperBound } from "./math";

const KNOWN_PRIMES: Record<number, number> = {
  0: 2,
  1: 3,
  2: 5,
  3: 7,
  4: 11,
  5: 13,
  6: 17,
  9: 23,
  24: 97,
  99: 541,
  999: 7_919,
  9_999: 104_729,
};

describe("estimateUpperBound", () => {
  describe("Positive Scenarios", () => {
    describe("small n lookup (n < 6)", () => {
      test.each([
        [0, 2],
        [1, 3],
        [2, 5],
        [3, 7],
        [4, 11],
        [5, 13],
      ])("n=%i returns exact prime %i", (n, expected) => {
        expect(estimateUpperBound(n)).toBe(expected);
      });
    });

    describe("Rosser's theorem path (n >= 6)", () => {
      test("returns a number greater than zero", () => {
        expect(estimateUpperBound(6)).toBeGreaterThan(0);
      });

      test("result is always an integer (Math.ceil applied)", () => {
        expect(Number.isInteger(estimateUpperBound(6))).toBe(true);
        expect(Number.isInteger(estimateUpperBound(99))).toBe(true);
      });

      test.each(
        Object.entries(KNOWN_PRIMES)
          .map(([n, actual]) => [Number(n), actual])
          .filter(([n]) => n >= 6),
      )("n=%i: estimate >= actual prime %i", (n, actual) => {
        expect(estimateUpperBound(n)).toBeGreaterThanOrEqual(actual);
      });

      test("estimate grows with n (monotonically increasing for large n)", () => {
        const ns = [10, 100, 1_000, 10_000];
        for (let i = 1; i < ns.length; i++)
          expect(estimateUpperBound(ns[i])).toBeGreaterThan(
            estimateUpperBound(ns[i - 1]),
          );
      });
    });
  });

  describe("Negative Scenarios", () => {
    test("throws an error for negative numbers", () => {
      expect(() => estimateUpperBound(-1)).toThrow(
        "n must be a non-negative integer",
      );
      expect(() => estimateUpperBound(-100)).toThrow(
        "n must be a non-negative integer",
      );
    });

    test("throws an error for non-integers", () => {
      expect(() => estimateUpperBound(1.5)).toThrow("n must be an integer");
      expect(() => estimateUpperBound(Math.PI)).toThrow("n must be an integer");
    });

    test("throws an error for NaN or Infinity", () => {
      expect(() => estimateUpperBound(NaN)).toThrow("n must be an integer");
      expect(() => estimateUpperBound(Infinity)).toThrow("n must be an integer");
    });
  });
});
