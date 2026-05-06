import { nthPrime } from "./prime-service";

describe("nthPrime", () => {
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

  // not required, just a fun challenge
  // test("100000000th prime is 2038074751", () => {
  //   expect(nthPrime(100_000_000)).toBe(2_038_074_751);
  // });
});
