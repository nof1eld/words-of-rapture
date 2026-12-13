import { describe, it, expect } from "vitest";
import { WORDS, randomWord } from "./WordBank";

describe("WordBank", () => {
  it("contains only lowercase a-z words", () => {
    for (const w of WORDS) expect(w).toMatch(/^[a-z]+$/);
  });

  it("respects the length range", () => {
    for (let i = 0; i < 50; i++) {
      const w = randomWord(new Set(), 4, 6);
      expect(w.length).toBeGreaterThanOrEqual(4);
      expect(w.length).toBeLessThanOrEqual(6);
    }
  });

  it("avoids used first letters when possible", () => {
    const avoid = new Set(["s", "g"]);
    for (let i = 0; i < 50; i++) {
      expect(avoid.has(randomWord(avoid, 3, 4)[0])).toBe(false);
    }
  });
});
