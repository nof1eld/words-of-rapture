import { GAME_W } from "./layout";

export interface Block {
  frame: number; // top-left frame index in the sheet
  w: number; // width in tiles
  h: number; // height in tiles
}

export interface Prop {
  block: Block;
  x: number; // bottom-center x in game pixels
  y: number; // bottom-center y in game pixels
  front?: boolean; // drawn above characters
}

export interface Rect {
  x: number; // source pixels in the sheet
  y: number;
  w: number;
  h: number;
}

export interface Theme {
  id: string;
  sheet: {
    key: string;
    path: string;
    tile: number;
    cols: number;
    scale: number;
  };
  ground: { base: number[]; accent: number[]; accentChance: number };
  props: Prop[];
  fogAlpha: number;
  // Optional wall frame. top/front = horizontal wall strips, side = vertical wall strips.
  border?: { top: Rect[]; front: Rect[]; side: Rect[] };
}

const PILLAR_A: Block = { frame: 128, w: 1, h: 2 };
const PILLAR_B: Block = { frame: 130, w: 1, h: 2 };
const POTION_A: Block = { frame: 77, w: 1, h: 2 };
const POTION_B: Block = { frame: 78, w: 1, h: 2 };
const POTION_C: Block = { frame: 79, w: 1, h: 2 };

// Plain walls only (no fountains).
// Horizontal: top face = lower 10 px of tiles 12-14, front face = upper 10 px of tiles 21-23.
// Vertical: 4 px wide line centered in tiles 29 and 38.
const DUNGEON: Theme = {
  id: "dungeon",
  sheet: {
    key: "dungeon",
    path: "assets/dungeon/dungeon.png",
    tile: 16,
    cols: 9,
    scale: 3,
  },
  ground: {
    base: [65, 66, 67, 74, 75, 76, 83, 84, 85],
    accent: [64, 73, 82, 91, 92, 93, 94],
    accentChance: 0.18,
  },
  border: {
    top: [
      { x: 48, y: 22, w: 16, h: 10 },
      { x: 64, y: 22, w: 16, h: 10 },
      { x: 80, y: 22, w: 16, h: 10 },
    ],
    front: [
      { x: 48, y: 32, w: 16, h: 10 },
      { x: 64, y: 32, w: 16, h: 10 },
      { x: 80, y: 32, w: 16, h: 10 },
    ],
    side: [
      { x: 38, y: 48, w: 4, h: 16 },
      { x: 38, y: 64, w: 4, h: 16 },
    ],
  },
  props: [
    { block: PILLAR_A, x: 24, y: 420 },
    { block: PILLAR_B, x: GAME_W - 24, y: 420 },
    { block: PILLAR_A, x: 24, y: 780 },
    { block: PILLAR_B, x: GAME_W - 24, y: 780 },
    { block: POTION_A, x: 24, y: 180 },
    { block: POTION_B, x: 24, y: 620 },
    { block: POTION_C, x: GAME_W - 24, y: 260 },
  ],
  fogAlpha: 0.11,
};

export const THEMES: Theme[] = [DUNGEON];

export function getTheme(): Theme {
  return DUNGEON;
}
