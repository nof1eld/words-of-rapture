import {
  MAX_RUN_MS,
  TUTORIAL_KILLS,
  WAVES,
  type EnemyKind,
  type Phase,
  type WaveDef,
} from "./config";

export interface WaveCallbacks {
  onPhase: (phase: Phase) => void;
  onSpawn: (kind: EnemyKind) => void;
}

const ORDER: Phase[] = [
  "tutorial",
  "wave1",
  "wave2",
  "wave3",
  "boss",
  "ending",
];

export class WaveManager {
  phase: Phase = "tutorial";
  elapsedMs = 0;
  timedOut = false;
  victory = false;
  private phaseMs = 0;
  private spawnAcc = 0;
  private kills = 0;
  private cb: WaveCallbacks;
  private rng: () => number;

  constructor(cb: WaveCallbacks, rng: () => number = Math.random) {
    this.cb = cb;
    this.rng = rng;
  }

  start(): void {
    this.enter("tutorial");
  }

  update(deltaMs: number): void {
    if (this.phase === "ending") return;
    this.elapsedMs += deltaMs;
    if (this.elapsedMs >= MAX_RUN_MS) {
      this.timedOut = true;
      this.enter("ending");
      return;
    }
    this.phaseMs += deltaMs;
    const wave = WAVES.find((w) => w.phase === this.phase);
    if (!wave) return;
    this.spawnAcc += deltaMs;
    if (this.spawnAcc >= wave.spawnEveryMs) {
      this.spawnAcc = 0;
      this.cb.onSpawn(this.pick(wave));
    }
    if (this.phaseMs >= wave.durationMs && this.phase !== "wave3")
      this.advance();
  }

  notifyKill(): void {
    if (this.phase !== "tutorial") return;
    this.kills++;
    if (this.kills >= TUTORIAL_KILLS) this.advance();
    else this.cb.onSpawn(this.pickTutorial());
  }

  notifyTutorialMiss(): void {
    if (this.phase === "tutorial") this.cb.onSpawn(this.pickTutorial());
  }

  finishBoss(): void {
    if (this.phase !== "boss") return;
    this.victory = true;
    this.enter("ending");
  }

  notifyArenaClear(): void {
    if (this.phase !== "wave3") return;
    const wave = WAVES.find((w) => w.phase === "wave3");
    if (wave && this.phaseMs >= wave.durationMs) this.advance();
  }

  /** Weighted random choice from the wave's pool. */
  private pick(wave: WaveDef): EnemyKind {
    const total = wave.enemies.reduce((sum, e) => sum + e.weight, 0);
    let r = this.rng() * total;
    for (const e of wave.enemies) {
      r -= e.weight;
      if (r < 0) return e.kind;
    }
    return wave.enemies[wave.enemies.length - 1].kind;
  }

  /** Tutorial uses simple creatures and plain skeletons. */
  private pickTutorial(): EnemyKind {
    const r = this.rng();
    if (r < 0.4) return "slime";
    if (r < 0.8) return "sporeling";
    return "skeleton";
  }

  private advance(): void {
    this.enter(ORDER[ORDER.indexOf(this.phase) + 1]);
  }

  private enter(phase: Phase): void {
    this.phase = phase;
    this.phaseMs = 0;
    this.spawnAcc = 0;
    this.cb.onPhase(phase);
    if (phase === "tutorial") this.cb.onSpawn(this.pickTutorial());
    if (phase === "boss") this.cb.onSpawn("orc");
    const wave = WAVES.find((w) => w.phase === phase);
    if (wave) this.cb.onSpawn(this.pick(wave));
  }
}
