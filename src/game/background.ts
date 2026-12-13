import Phaser from "phaser";
import type { Block, Rect, Theme } from "./themes";
import { GAME_H as H, GAME_W as W } from "./layout";

type BorderKind = "top" | "front" | "side";

interface Puff {
  img: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
}

function ensureFogBlob(scene: Phaser.Scene): void {
  if (scene.textures.exists("fog_blob")) return;
  const tex = scene.textures.createCanvas("fog_blob", 128, 128);
  if (!tex) return;
  const ctx = tex.getContext();
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.5, "rgba(255,255,255,0.45)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  tex.refresh();
}

/**
 * Random fog: soft puffs with random size, shape, rotation, opacity and speed,
 * spawned at random x above the screen and drifting downward. Far puffs are
 * slower and drawn behind near puffs. fogAlpha is the opacity of the strongest puffs.
 */
function startFog(scene: Phaser.Scene, theme: Theme): void {
  ensureFogBlob(scene);
  const puffs: Puff[] = [];

  const spawn = (anywhere: boolean): void => {
    const near = Math.random() < 0.5;
    const w = near
      ? Phaser.Math.Between(260, 460)
      : Phaser.Math.Between(180, 320);
    const h = Math.round(w * Phaser.Math.FloatBetween(0.5, 0.9));
    const y = anywhere ? Phaser.Math.Between(-h, H) : -h;
    const img = scene.add
      .image(Phaser.Math.Between(0, W), y, "fog_blob")
      .setDisplaySize(w, h)
      .setAngle(Phaser.Math.Between(0, 179))
      .setTint(0xc8d2ff)
      .setAlpha(theme.fogAlpha * Phaser.Math.FloatBetween(0.6, 1.2))
      .setDepth(near ? -60 : -70);
    puffs.push({
      img,
      vx: Phaser.Math.FloatBetween(-4, 4),
      vy: near
        ? Phaser.Math.FloatBetween(14, 24)
        : Phaser.Math.FloatBetween(6, 12),
    });
  };

  for (let i = 0; i < 10; i++) spawn(true);

  const schedule = (): void => {
    scene.time.delayedCall(Phaser.Math.Between(3000, 7000), () => {
      spawn(false);
      schedule();
    });
  };
  schedule();

  const onUpdate = (_time: number, delta: number): void => {
    const dt = delta / 1000;
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      p.img.x += p.vx * dt;
      p.img.y += p.vy * dt;
      if (p.img.y - Math.max(p.img.displayWidth, p.img.displayHeight) / 2 > H) {
        p.img.destroy();
        puffs.splice(i, 1);
      }
    }
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, onUpdate);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.events.off(Phaser.Scenes.Events.UPDATE, onUpdate);
  });
}

function ensureBorderFrames(
  scene: Phaser.Scene,
  theme: Theme,
): Record<BorderKind, string[]> {
  const out: Record<BorderKind, string[]> = { top: [], front: [], side: [] };
  const border = theme.border;
  if (!border) return out;
  const tex = scene.textures.get(theme.sheet.key);
  const add = (kind: BorderKind, rects: Rect[]): void => {
    rects.forEach((r, i) => {
      const name = `${theme.id}_border_${kind}_${i}`;
      if (!tex.has(name)) tex.add(name, 0, r.x, r.y, r.w, r.h);
      out[kind].push(name);
    });
  };
  add("top", border.top);
  add("front", border.front);
  add("side", border.side);
  return out;
}

/**
 * Wall frame, open at the top. The horizontal wall on the bottom edge uses the horizontal pieces:
 * a top-face strip over a front-face strip. Vertical walls (left and right edges)
 * use the vertical pieces. Vertical walls are drawn first so the bottom wall covers their ends.
 */
function drawBorder(
  scene: Phaser.Scene,
  theme: Theme,
  rng: Phaser.Math.RandomDataGenerator,
): void {
  const border = theme.border;
  if (!border) return;
  const names = ensureBorderFrames(scene, theme);
  const s = theme.sheet.scale;
  const hw = border.top[0].w * s; // horizontal piece width in game pixels
  const hh = border.top[0].h * s; // horizontal piece height
  const vw = border.side[0].w * s; // vertical piece width
  const vh = border.side[0].h * s; // vertical piece height

  const put = (kind: BorderKind, x: number, y: number, depth: number): void => {
    scene.add
      .image(x, y, theme.sheet.key, rng.pick(names[kind]))
      .setOrigin(0)
      .setScale(s)
      .setDepth(depth);
  };

  for (let y = 0; y < H - 2 * hh; y += vh) {
    put("side", 0, y, -86);
    put("side", W - vw, y, -86);
  }

  // Bottom wall only: the top edge is open so monsters can enter
  const cols = Math.ceil(W / hw);
  for (let c = 0; c < cols; c++) {
    put("top", c * hw, H - 2 * hh, -85);
    put("front", c * hw, H - hh, -85);
  }
}

function addBlock(
  scene: Phaser.Scene,
  theme: Theme,
  block: Block,
  x: number,
  y: number,
  depth: number,
): void {
  const s = theme.sheet;
  const px = s.tile * s.scale;
  const container = scene.add
    .container(Math.round(x - (block.w * px) / 2), Math.round(y - block.h * px))
    .setDepth(depth);
  for (let r = 0; r < block.h; r++) {
    for (let c = 0; c < block.w; c++) {
      const img = scene.add
        .image(c * px, r * px, s.key, block.frame + r * s.cols + c)
        .setOrigin(0)
        .setScale(s.scale);
      container.add(img);
    }
  }
}

/**
 * Depths: ground -100, props -90, vertical walls -86, horizontal walls -85,
 * far fog -70, near fog -60, characters/HUD 0, front props 100.
 */
export function buildBackground(scene: Phaser.Scene, theme: Theme): void {
  const s = theme.sheet;
  const px = s.tile * s.scale;
  const rng = new Phaser.Math.RandomDataGenerator([theme.id]);

  // Ground
  const gc = Math.ceil(W / px);
  const gr = Math.ceil(H / px);
  for (let r = 0; r < gr; r++) {
    for (let c = 0; c < gc; c++) {
      const accent =
        theme.ground.accent.length > 0 &&
        rng.frac() < theme.ground.accentChance;
      const frame = rng.pick(accent ? theme.ground.accent : theme.ground.base);
      scene.add
        .image(c * px, r * px, s.key, frame)
        .setOrigin(0)
        .setScale(s.scale)
        .setDepth(-100);
    }
  }

  // Props (front props are drawn above characters)
  for (const p of theme.props) {
    addBlock(scene, theme, p.block, p.x, p.y, p.front ? 100 : -90);
  }

  drawBorder(scene, theme, rng);
  startFog(scene, theme);
}
