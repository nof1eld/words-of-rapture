import Phaser from "phaser";
import type { EnemyKind } from "../../core/config";

export type Variant =
  | "plain"
  | "sword"
  | "bow"
  | "shield"
  | "slime"
  | "sporeling";

interface Clip {
  row: number; // first row of the animation (facing down)
  count: number; // number of frames
}

interface SheetDef {
  path: string; // under public/assets/
  frame: number; // square frame size in source px
  cols: number; // columns in the sheet
  originY: number; // where the feet sit inside the frame (0..1)
  head: number; // feet-to-head-top height in source px (positions the word label)
  walk: Clip;
  hurt: Clip;
  death: Clip;
}

// Skeleton sheets: 48x48 frames, 8 columns, 4 rows per animation (down, down-left, up-left, up).
function skeleton(file: string, hurtRow: number, deathRow: number): SheetDef {
  return {
    path: `skeletons/${file}`,
    frame: 48,
    cols: 8,
    originY: 0.65,
    head: 20,
    walk: { row: 4, count: 8 },
    hurt: { row: hurtRow, count: 4 },
    death: { row: deathRow, count: 5 },
  };
}

const SHEETS: Record<Variant, SheetDef> = {
  plain: skeleton("skeleton-normal.png", 8, 12),
  sword: skeleton("skeleton-sword.png", 12, 16),
  bow: skeleton("skeleton-bow.png", 12, 16),
  shield: skeleton("skeleton-shield.png", 16, 20),
  // Top-Down Monsters LITE: 32x32 frames, ground line at y=29
  slime: {
    path: "monsters/slime.png",
    frame: 32,
    cols: 8,
    originY: 30 / 32,
    head: 18,
    walk: { row: 4, count: 6 },
    hurt: { row: 16, count: 3 },
    death: { row: 20, count: 8 },
  },
  sporeling: {
    path: "monsters/sporeling.png",
    frame: 32,
    cols: 11,
    originY: 30 / 32,
    head: 20,
    walk: { row: 4, count: 6 },
    hurt: { row: 20, count: 3 },
    death: { row: 24, count: 8 },
  },
};

const VARIANTS = Object.keys(SHEETS) as Variant[];

const KIND_VARIANTS: Record<EnemyKind, Variant[]> = {
  slime: ["slime"],
  sporeling: ["sporeling"],
  skeleton: ["plain"],
  swordsman: ["sword"],
  archer: ["bow"],
  guard: ["shield"],
  orc: ["shield"], // boss: big tinted shield skeleton
};
const KIND_SCALE: Record<EnemyKind, number> = {
  slime: 3,
  sporeling: 3,
  skeleton: 3,
  swordsman: 3,
  archer: 3,
  guard: 3,
  orc: 6,
};
const KIND_TINT: Partial<Record<EnemyKind, number>> = { orc: 0xff8a8a };

export function loadEnemies(scene: Phaser.Scene): void {
  for (const v of VARIANTS) {
    const s = SHEETS[v];
    scene.load.spritesheet(`enemy-${v}`, `assets/${s.path}`, {
      frameWidth: s.frame,
      frameHeight: s.frame,
    });
  }
}

export function createEnemyAnims(scene: Phaser.Scene): void {
  const a = scene.anims;
  if (a.exists("enemy-plain-walk")) return;
  const fallbackVariants = new Set<Variant>();
  for (const v of VARIANTS) {
    const key = `enemy-${v}`;
    if (!scene.textures.exists(key)) {
      fallbackVariants.add(v);
      const tex = scene.textures.createCanvas(key, 48, 48);
      if (tex) {
        const ctx = tex.getContext();
        ctx.fillStyle = v === "slime" || v === "sporeling" ? "#55cc66" : "#e6e6d2";
        ctx.beginPath();
        ctx.ellipse(24, 30, 18, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        tex.refresh();
      }
    }
  }
  for (const v of VARIANTS) {
    const key = `enemy-${v}`;
    const s = SHEETS[v];
    if (fallbackVariants.has(v)) {
      const frames = [{ key, frame: 0 }];
      a.create({ key: `${key}-walk`, frames, frameRate: 8, repeat: -1 });
      a.create({ key: `${key}-hurt`, frames, frameRate: 12, repeat: 0 });
      a.create({ key: `${key}-death`, frames, frameRate: 10, repeat: 0 });
      continue;
    }
    const range = (clip: Clip) =>
      a.generateFrameNumbers(key, {
        start: clip.row * s.cols,
        end: clip.row * s.cols + clip.count - 1,
      });
    a.create({ key: `${key}-walk`, frames: range(s.walk), frameRate: 8, repeat: -1 });
    a.create({ key: `${key}-hurt`, frames: range(s.hurt), frameRate: 12, repeat: 0 });
    a.create({ key: `${key}-death`, frames: range(s.death), frameRate: 10, repeat: 0 });
  }
}

/**
 * Creates a walking enemy sprite whose feet are at (x, y).
 * Data "head" = feet-to-head height in game pixels, "aim" = half of it (torso).
 */
export function createEnemySprite(
  scene: Phaser.Scene,
  kind: EnemyKind,
  x: number,
  y: number,
): Phaser.GameObjects.Sprite {
  const options = KIND_VARIANTS[kind];
  const variant = options[Math.floor(Math.random() * options.length)];
  const s = SHEETS[variant];
  const scale = KIND_SCALE[kind];
  const sprite = scene.add
    .sprite(x, y, `enemy-${variant}`)
    .setOrigin(0.5, s.originY)
    .setScale(scale);
  sprite.setData("variant", variant);
  sprite.setData("baseScale", scale);
  sprite.setData("head", s.head * scale);
  sprite.setData("aim", (s.head * scale) / 2);
  const tint = KIND_TINT[kind];
  if (tint !== undefined) {
    sprite.setData("baseTint", tint);
    sprite.setTint(tint);
  }
  sprite.play(`enemy-${variant}-walk`);
  return sprite;
}

export function playEnemyHurt(sprite: Phaser.GameObjects.Sprite): void {
  const v = sprite.getData("variant") as Variant;
  sprite.play(`enemy-${v}-hurt`).chain(`enemy-${v}-walk`);
}

/** Plays the death animation, then fades the sprite out and destroys it. */
export function playEnemyDeath(sprite: Phaser.GameObjects.Sprite): void {
  const v = sprite.getData("variant") as Variant;
  sprite.play(`enemy-${v}-death`);
  sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
    sprite.scene.tweens.add({
      targets: sprite,
      alpha: 0,
      duration: 400,
      onComplete: () => sprite.destroy(),
    });
  });
}

export function playEnemyHit(sprite: Phaser.GameObjects.Sprite): void {
  const baseTint = sprite.getData("baseTint") as number | undefined;
  const baseScale =
    (sprite.getData("baseScale") as number | undefined) ?? sprite.scale;
  sprite.setTint(0xffffff);
  sprite.setAlpha(0.75);
  sprite.setScale(baseScale);
  sprite.scene.tweens.add({
    targets: sprite,
    scaleX: baseScale * 1.12,
    scaleY: baseScale * 1.12,
    yoyo: true,
    duration: 80,
    onComplete: () => {
      if (sprite.active) sprite.setScale(baseScale);
    },
  });
  sprite.scene.time.delayedCall(140, () => {
    if (!sprite.active) return;
    sprite.setScale(baseScale);
    sprite.setAlpha(1);
    if (baseTint !== undefined) sprite.setTint(baseTint);
    else sprite.clearTint();
  });
}

export function createFallbackEnemies(scene: Phaser.Scene): void {
  const fallbackVariants = new Set<Variant>();
  for (const v of VARIANTS) {
    const key = `enemy-${v}`;
    if (!scene.textures.exists(key)) {
      fallbackVariants.add(v);
      const tex = scene.textures.createCanvas(key, 48, 48);
      if (tex) {
        const ctx = tex.getContext();
        ctx.fillStyle = v === "slime" || v === "sporeling" ? "#55cc66" : "#e6e6d2";
        ctx.beginPath();
        ctx.ellipse(24, 30, 18, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        tex.refresh();
      }
    }
  }
  for (const v of VARIANTS) {
    const key = `enemy-${v}`;
    const s = SHEETS[v];
    const range = (clip: Clip) =>
      scene.anims.generateFrameNumbers(key, {
        start: clip.row * s.cols,
        end: clip.row * s.cols + clip.count - 1,
      });
    scene.anims.create({
      key: `${key}-walk`,
      frames: range(s.walk),
      frameRate: 8,
      repeat: -1,
    });
    scene.anims.create({
      key: `${key}-hurt`,
      frames: range(s.hurt),
      frameRate: 12,
      repeat: 0,
    });
    scene.anims.create({
      key: `${key}-death`,
      frames: range(s.death),
      frameRate: 10,
      repeat: 0,
    });
  }
}
