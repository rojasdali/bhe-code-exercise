import { assertValidIndex } from "./validation";
import { MAX_INDEX } from "./constants";

describe("validation", () => {
  describe("assertValidIndex", () => {
    describe("Positive Scenarios", () => {
      test("does not throw for valid indices", () => {
        expect(() => assertValidIndex(0)).not.toThrow();
        expect(() => assertValidIndex(100)).not.toThrow();
        expect(() => assertValidIndex(MAX_INDEX)).not.toThrow();
      });
    });

    describe("Negative Scenarios", () => {
      test("throws for negative numbers", () => {
        expect(() => assertValidIndex(-1)).toThrow("index must be a non-negative integer");
        expect(() => assertValidIndex(-100)).toThrow("index must be a non-negative integer");
      });

      test("throws for non-integers", () => {
        expect(() => assertValidIndex(1.5)).toThrow("index must be an integer");
        expect(() => assertValidIndex(NaN)).toThrow("index must be an integer");
        expect(() => assertValidIndex(Infinity)).toThrow("index must be an integer");
      });

      test("throws for indices exceeding MAX_INDEX", () => {
        expect(() => assertValidIndex(MAX_INDEX + 1)).toThrow(
          `index exceeds maximum supported value of ${MAX_INDEX.toLocaleString()}`,
        );
      });
    });
  });
});
