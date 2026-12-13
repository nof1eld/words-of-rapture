import Phaser from "phaser";

export type Facing = "up" | "down" | "left" | "right";

// Row indexes in the sheet (4 columns, 48x48 frames, 18 rows).
// If the wizard turns the wrong way left/right, swap those two numbers.
const IDLE_ROW: Record<Facing, number> = { down: 0, up: 1, left: 2, right: 3 };
const CAST_ROW: Record<Facing, number> = {
  down: 12,
  up: 13,
  left: 14,
  right: 15,
};
const HURT_ROW = 16;
const FX_ROW = 17;
const COLS = 4;
const FACINGS: Facing[] = ["down", "up", "left", "right"];

export const WIZARD_KEY = "wizard";
export const WIZARD_SCALE = 3;
export const BOLT_FRAME = FX_ROW * COLS; // row 17, column 0: the blue bolt

export function loadWizard(scene: Phaser.Scene): void {
  scene.load.spritesheet(WIZARD_KEY, "assets/wizard/wizard.png", {
    frameWidth: 48,
    frameHeight: 48,
  });
}

function rowFrames(row: number, from = 0, to = COLS - 1): number[] {
  return Array.from({ length: to - from + 1 }, (_, i) => row * COLS + from + i);
}

export function createWizardAnims(scene: Phaser.Scene): void {
  const a = scene.anims;
  if (a.exists("wizard-hurt")) return;
  if (!scene.textures.exists(WIZARD_KEY)) {
    const tex = scene.textures.createCanvas(WIZARD_KEY, 48, 48);
    if (tex) {
      const ctx = tex.getContext();
      ctx.fillStyle = "#44cc88";
      ctx.beginPath();
      ctx.arc(24, 24, 18, 0, Math.PI * 2);
      ctx.fill();
      tex.refresh();
    }
    for (const f of FACINGS) {
      a.create({
        key: `wizard-idle-${f}`,
        frames: [{ key: WIZARD_KEY, frame: 0 }],
        frameRate: 6,
        repeat: -1,
      });
      a.create({
        key: `wizard-cast-${f}`,
        frames: [{ key: WIZARD_KEY, frame: 0 }],
        frameRate: 14,
        repeat: 0,
      });
    }
    a.create({
      key: "wizard-hurt",
      frames: [{ key: WIZARD_KEY, frame: 0 }],
      frameRate: 8,
      repeat: 0,
    });
    a.create({
      key: "wizard-die",
      frames: [{ key: WIZARD_KEY, frame: 0 }],
      frameRate: 5,
      repeat: 0,
    });
    a.create({
      key: "wizard-impact",
      frames: [{ key: WIZARD_KEY, frame: 0 }],
      frameRate: 16,
      repeat: 0,
    });
    return;
  }
  for (const f of FACINGS) {
    a.create({
      key: `wizard-idle-${f}`,
      frames: a.generateFrameNumbers(WIZARD_KEY, {
        frames: rowFrames(IDLE_ROW[f]),
      }),
      frameRate: 6,
      repeat: -1,
    });
    a.create({
      key: `wizard-cast-${f}`,
      frames: a.generateFrameNumbers(WIZARD_KEY, {
        frames: rowFrames(CAST_ROW[f]),
      }),
      frameRate: 14,
      repeat: 0,
    });
  }
  a.create({
    key: "wizard-hurt",
    frames: a.generateFrameNumbers(WIZARD_KEY, {
      frames: rowFrames(HURT_ROW, 0, 1),
    }),
    frameRate: 8,
    repeat: 0,
  });
  a.create({
    key: "wizard-die",
    frames: a.generateFrameNumbers(WIZARD_KEY, { frames: rowFrames(HURT_ROW) }),
    frameRate: 5,
    repeat: 0,
  });
  a.create({
    key: "wizard-impact",
    frames: a.generateFrameNumbers(WIZARD_KEY, {
      frames: rowFrames(FX_ROW, 1, 3),
    }),
    frameRate: 16,
    repeat: 0,
  });
}

export class Wizard {
  readonly sprite: Phaser.GameObjects.Sprite;
  private scene: Phaser.Scene;
  private facing: Facing = "up";

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.scene = scene;
    this.sprite = scene.add
      .sprite(x, y, WIZARD_KEY)
      .setOrigin(0.5, 0.67)
      .setScale(WIZARD_SCALE)
      .setDepth(100);
    this.sprite.play(`wizard-idle-${this.facing}`);
  }

  /** Plays the cast animation facing the target, then returns to idle. */
  cast(targetX: number, targetY: number): void {
    const dx = targetX - this.sprite.x;
    const dy = targetY - this.sprite.y;
    this.facing =
      Math.abs(dx) > Math.abs(dy) * 1.1 ? (dx < 0 ? "left" : "right") : "up";
    this.sprite
      .play(`wizard-cast-${this.facing}`)
      .chain(`wizard-idle-${this.facing}`);
  }

  hurt(): void {
    this.sprite.play("wizard-hurt").chain(`wizard-idle-${this.facing}`);
    this.sprite.setTint(0xff8888);
    this.scene.time.delayedCall(150, () => this.sprite.clearTint());
  }

  /** Plays hurt then fall, holds the last frame briefly, then calls onDone. */
  die(onDone: () => void): void {
    this.sprite.play("wizard-die");
    this.sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      this.scene.time.delayedCall(600, onDone);
    });
  }
}
