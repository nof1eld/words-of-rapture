import Phaser from "phaser";
import { button } from "../ui";
import { CX, GAME_H } from "../layout";
import { startMusic } from "../audio";
import { WIZARD_KEY, WIZARD_SCALE } from "../entities/Wizard";

export class TitleScene extends Phaser.Scene {
  constructor() {
    super("Title");
  }

  create() {
    startMusic();
    this.cameras.main.setBackgroundColor("#0d0b1e");

    this.addCharacters();
    this.addMagicDust();
    this.addFloatingRunes();

    // ---------- Brown glowing title (two lines so it never covers the characters) ----------
    const line1 = this.add
      .text(CX, 222, "Words of", {
        fontFamily: "monospace",
        fontSize: "34px",
        color: "#e8cfa6",
        stroke: "#5a3a1c",
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setShadow(0, 0, "#c98a4b", 16, true, true);

    const line2 = this.add
      .text(CX, 280, "Rapture", {
        fontFamily: "monospace",
        fontSize: "72px",
        color: "#f4dfbc",
        stroke: "#6b4423",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setShadow(0, 0, "#c98a4b", 24, true, true);

    // pulsing glow
    this.tweens.addCounter({
      from: 12,
      to: 36,
      duration: 1700,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
      onUpdate: (tween) => {
        const v = Number(tween.getValue());
        line1.setShadow(0, 0, "#c98a4b", v * 0.5, true, true);
        line2.setShadow(0, 0, "#c98a4b", v, true, true);
      },
    });
    // slow floating (both lines together)
    this.tweens.add({
      targets: line1,
      y: 214,
      duration: 2600,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
    this.tweens.add({
      targets: line2,
      y: 272,
      duration: 2600,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    this.add
      .text(CX, 352, "A typing spell-battle", {
        fontFamily: "monospace",
        fontSize: "22px",
        color: "#d9bd97",
      })
      .setOrigin(0.5)
      .setShadow(0, 0, "#8a5a2b", 10, true, true);

    // ---------- Buttons (same size as before, no movement) ----------
    this.magicButton(CX, 520, "Play", () => this.scene.start("Game"));
    this.magicButton(CX, 610, "Settings", () => this.scene.start("Settings"));

    this.add
      .text(CX, GAME_H - 60, "Press Enter to play", {
        fontFamily: "monospace",
        fontSize: "16px",
        color: "#a58a68",
      })
      .setOrigin(0.5);

    this.input.keyboard!.once("keydown-ENTER", () => this.scene.start("Game"));
  }

  // wizard + enemies standing in the background, behind everything
  private addCharacters() {
    const w = this.scale.width;
    const h = this.scale.height;

    // wizard (bottom left)
    if (this.textures.exists(WIZARD_KEY) && this.anims.exists("wizard-idle-down")) {
      const x = w * 0.2;
      const y = h * 0.84;
      const wiz = this.add
        .sprite(x, y, WIZARD_KEY)
        .setOrigin(0.5, 1)
        .setScale(WIZARD_SCALE)
        .setDepth(-10);
      wiz.play("wizard-idle-down");
      this.addAura(x, y, 90, 0.3);
      this.tweens.add({
        targets: wiz,
        y: y - 6,
        duration: 2000,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }

    // enemies: variant, x, y (fractions), scale, alpha, originY (feet), aura width
    const enemies = [
      { v: "sword", x: 0.8, y: 0.84, s: 3, a: 0.95, oy: 0.65, aw: 90 },
      { v: "bow", x: 0.14, y: 0.27, s: 2, a: 0.35, oy: 0.65, aw: 60 },
      { v: "shield", x: 0.86, y: 0.28, s: 2, a: 0.35, oy: 0.65, aw: 60 },
      { v: "slime", x: 0.1, y: 0.95, s: 2.5, a: 0.9, oy: 30 / 32, aw: 50 },
      { v: "sporeling", x: 0.9, y: 0.95, s: 2.5, a: 0.9, oy: 30 / 32, aw: 50 },
    ];

    enemies.forEach((e) => {
      const key = `enemy-${e.v}`;
      if (!this.textures.exists(key) || !this.anims.exists(`${key}-walk`)) return;
      const x = w * e.x;
      const y = h * e.y;
      const sp = this.add
        .sprite(x, y, key)
        .setOrigin(0.5, e.oy)
        .setScale(e.s)
        .setAlpha(e.a)
        .setTint(0xd8c4ff)
        .setDepth(-10);
      sp.play(`${key}-walk`);
      sp.anims.timeScale = 0.5; // calm, slow steps
      this.addAura(x, y, e.aw, 0.25 * e.a);
    });
  }

  // purple glow under feet
  private addAura(x: number, y: number, width: number, alpha: number) {
    const aura = this.add
      .ellipse(x, y - 2, width, 14, 0xa855f7, alpha)
      .setDepth(-11)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({
      targets: aura,
      alpha: { from: alpha * 0.5, to: alpha * 1.5 },
      duration: 2000,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
  }

  // same size as the normal button: purple background, brown writing, no movement
  private magicButton(x: number, y: number, label: string, onClick: () => void) {
    const t = button(this, x, y, label, onClick);
    t.off("pointerover");
    t.off("pointerout");

    const b = t.getBounds();
    const glow = this.add
      .rectangle(b.centerX, b.centerY, b.width + 14, b.height + 14, 0xc98a4b, 0.1)
      .setDepth(-1);
    const frame = this.add
      .rectangle(b.centerX, b.centerY, b.width, b.height)
      .setStrokeStyle(2, 0x9a6a3a);

    const normal = () => {
      t.setColor("#e8cfa6");
      t.setBackgroundColor("#1a1236");
      t.setShadow(0, 0, "#c98a4b", 8, true, true);
      frame.setStrokeStyle(2, 0x9a6a3a);
      glow.setFillStyle(0xc98a4b, 0.1);
    };
    const hover = () => {
      t.setColor("#fff1d6");
      t.setBackgroundColor("#2e1a5e");
      t.setShadow(0, 0, "#e0a35c", 20, true, true);
      frame.setStrokeStyle(2, 0xe0b97a);
      glow.setFillStyle(0xe0a35c, 0.25);
    };

    normal();
    t.on("pointerover", hover);
    t.on("pointerout", normal);
    return t;
  }

  // small glowing particles drifting upwards
  private addMagicDust() {
    const w = this.scale.width;
    const h = this.scale.height;
    const colors = [0xa855f7, 0xc9a7ff, 0x6366f1, 0xe4ccff];
    for (let i = 0; i < 40; i++) {
      const dot = this.add
        .circle(
          Phaser.Math.Between(0, w),
          Phaser.Math.Between(0, h),
          Phaser.Math.FloatBetween(1.5, 3.5),
          Phaser.Utils.Array.GetRandom(colors),
          0,
        )
        .setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({
        targets: dot,
        y: dot.y - Phaser.Math.Between(60, 160),
        x: dot.x + Phaser.Math.Between(-30, 30),
        alpha: { from: 0, to: Phaser.Math.FloatBetween(0.4, 0.9) },
        duration: Phaser.Math.Between(2500, 5000),
        yoyo: true,
        repeat: -1,
        delay: Phaser.Math.Between(0, 3000),
        ease: "Sine.easeInOut",
      });
    }
  }

  // faint magic symbols floating in the background
  private addFloatingRunes() {
    const w = this.scale.width;
    const h = this.scale.height;
    const glyphs = ["✦", "✧", "✶", "☾", "✺"];
    for (let i = 0; i < 12; i++) {
      const rune = this.add
        .text(
          Phaser.Math.Between(20, w - 20),
          Phaser.Math.Between(40, h - 40),
          Phaser.Utils.Array.GetRandom(glyphs),
          {
            fontFamily: "monospace",
            fontSize: `${Phaser.Math.Between(18, 34)}px`,
            color: "#8b5cf6",
          },
        )
        .setOrigin(0.5)
        .setAlpha(0.15)
        .setShadow(0, 0, "#a855f7", 10, true, true);
      this.tweens.add({
        targets: rune,
        y: rune.y - Phaser.Math.Between(20, 50),
        alpha: { from: 0.12, to: 0.4 },
        angle: Phaser.Math.Between(-15, 15),
        duration: Phaser.Math.Between(2500, 4500),
        yoyo: true,
        repeat: -1,
        delay: Phaser.Math.Between(0, 2000),
        ease: "Sine.easeInOut",
      });
    }
  }
}