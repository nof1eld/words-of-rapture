import { describe, it, expect } from "vitest";
import { WaveManager } from "./WaveManager";
import type { EnemyKind, Phase } from "./config";

const CREATURES: EnemyKind[] = ["slime", "sporeling"];

function lcg(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** Runs waves 1-3 with a fixed random sequence and records which kinds spawned in each. */
function simulate(): Record<string, Set<EnemyKind>> {
  const byPhase: Record<string, Set<EnemyKind>> = {};
  let current: Phase = "tutorial";
  const w = new WaveManager(
    {
      onPhase: (p) => {
        current = p;
      },
      onSpawn: (k) => {
        if (!byPhase[current]) byPhase[current] = new Set();
        byPhase[current].add(k);
      },
    },
    lcg(1),
  );
  w.start();
  for (let i = 0; i < 3; i++) w.notifyKill();
  let wave3Ms = 0;
  while (w.phase === "wave1" || w.phase === "wave2" || w.phase === "wave3") {
    w.update(500);
    if (w.phase === "wave3") {
      wave3Ms += 500;
      if (wave3Ms >= 40000) w.notifyArenaClear();
    }
  }
  return byPhase;
}

describe("wave mixes", () => {
  it("tutorial mixes simple creatures and plain skeletons", () => {
    const kinds = new Set<EnemyKind>();
    const values = [0.1, 0.5, 0.9];
    let i = 0;
    const w = new WaveManager(
      {
        onPhase: () => {},
        onSpawn: (k) => kinds.add(k),
      },
      () => values[i++ % values.length],
    );
    w.start();
    w.notifyTutorialMiss();
    w.notifyTutorialMiss();
    w.notifyTutorialMiss();
    expect([...kinds].sort()).toEqual(["skeleton", "slime", "sporeling"]);
  });

  it("wave 1 mixes simple skeletons with creatures only", () => {
    const kinds = simulate()["wave1"];
    expect([...kinds].sort()).toEqual(["skeleton", "slime", "sporeling"]);
  });

  it("wave 2 adds armed skeletons next to creatures", () => {
    const kinds = simulate()["wave2"];
    expect(kinds.has("swordsman")).toBe(true);
    expect(kinds.has("archer")).toBe(true);
    expect(CREATURES.some((c) => kinds.has(c))).toBe(true);
  });

  it("wave 3 adds guards and still has creatures", () => {
    const kinds = simulate()["wave3"];
    expect(kinds.has("guard")).toBe(true);
    expect(CREATURES.some((c) => kinds.has(c))).toBe(true);
  });
});
