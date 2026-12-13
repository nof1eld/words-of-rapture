export type EnemyKind =
  | "slime"
  | "sporeling"
  | "skeleton"
  | "swordsman"
  | "archer"
  | "guard"
  | "orc";
export type Phase =
  | "tutorial"
  | "wave1"
  | "wave2"
  | "wave3"
  | "boss"
  | "ending";

export interface EnemyDef {
  speed: number; // px per second
  minLen: number;
  maxLen: number;
}

export const ENEMIES: Record<EnemyKind, EnemyDef> = {
  slime: { speed: 45, minLen: 3, maxLen: 4 },
  sporeling: { speed: 55, minLen: 3, maxLen: 5 },
  skeleton: { speed: 60, minLen: 4, maxLen: 5 },
  swordsman: { speed: 80, minLen: 4, maxLen: 6 },
  archer: { speed: 55, minLen: 5, maxLen: 7 },
  guard: { speed: 48, minLen: 6, maxLen: 8 },
  orc: { speed: 25, minLen: 7, maxLen: 9 }, // boss
};

export interface WaveDef {
  phase: Phase;
  enemies: { kind: EnemyKind; weight: number }[]; // weighted pool
  durationMs: number;
  spawnEveryMs: number;
}

export const WAVES: WaveDef[] = [
  {
    phase: "wave1",
    enemies: [
      { kind: "skeleton", weight: 4 },
      { kind: "slime", weight: 3 },
      { kind: "sporeling", weight: 3 },
    ],
    durationMs: 40000,
    spawnEveryMs: 2400,
  },
  {
    phase: "wave2",
    enemies: [
      { kind: "swordsman", weight: 3 },
      { kind: "sporeling", weight: 3 },
      { kind: "skeleton", weight: 2 },
      { kind: "slime", weight: 2 },
      { kind: "archer", weight: 2 },
    ],
    durationMs: 40000,
    spawnEveryMs: 2200,
  },
  {
    phase: "wave3",
    enemies: [
      { kind: "guard", weight: 4 },
      { kind: "swordsman", weight: 3 },
      { kind: "archer", weight: 3 },
      { kind: "slime", weight: 2 },
      { kind: "sporeling", weight: 2 },
      { kind: "skeleton", weight: 1 },
    ],
    durationMs: 40000,
    spawnEveryMs: 2000,
  },
];

export const PHASE_LABEL: Record<Phase, string> = {
  tutorial: "Tutorial",
  wave1: "Wave 1/3",
  wave2: "Wave 2/3",
  wave3: "Wave 3/3",
  boss: "BOSS",
  ending: "",
};

export const TUTORIAL_KILLS = 3;
export const BOSS_WORDS = 3;
export const MAX_RUN_MS = 240000;
export const PLAYER_HP = 3;
