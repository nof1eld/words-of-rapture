import { describe, it, expect } from "vitest";
import { WaveManager } from "./WaveManager";
import { MAX_RUN_MS, type EnemyKind, type Phase } from "./config";

function make() {
  const phases: Phase[] = [];
  const spawns: EnemyKind[] = [];
  const w = new WaveManager({
    onPhase: (p) => phases.push(p),
    onSpawn: (k) => spawns.push(k),
  });
  w.start();
  return { w, phases, spawns };
}

describe("WaveManager", () => {
  it("starts in the tutorial and spawns a simple enemy", () => {
    const { w, spawns } = make();
    expect(w.phase).toBe("tutorial");
    expect(["slime", "sporeling", "skeleton"]).toContain(spawns[0]);
  });

  it("tutorial ends after 3 kills", () => {
    const { w } = make();
    w.notifyKill();
    w.notifyKill();
    expect(w.phase).toBe("tutorial");
    w.notifyKill();
    expect(w.phase).toBe("wave1");
  });

  it("waves advance by time until the boss", () => {
    const { w, spawns } = make();
    for (let i = 0; i < 3; i++) w.notifyKill();
    w.update(40000);
    expect(w.phase).toBe("wave2");
    w.update(40000);
    expect(w.phase).toBe("wave3");
    w.update(40000);
    w.notifyArenaClear();
    expect(w.phase).toBe("boss");
    expect(spawns).toContain("orc");
  });

  it("finishing the boss ends the run with victory", () => {
    const { w } = make();
    for (let i = 0; i < 3; i++) w.notifyKill();
    w.update(40000);
    w.update(40000);
    w.update(40000);
    w.notifyArenaClear();
    w.finishBoss();
    expect(w.phase).toBe("ending");
    expect(w.victory).toBe(true);
  });

  it("times out at MAX_RUN_MS", () => {
    const { w } = make();
    w.update(MAX_RUN_MS);
    expect(w.phase).toBe("ending");
    expect(w.timedOut).toBe(true);
    expect(w.victory).toBe(false);
  });
});
