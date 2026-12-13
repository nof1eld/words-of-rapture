import Phaser from "phaser";
import { button } from "../ui";
import { applyVolumes, playSfx } from "../audio";
import { getSettings, saveSettings } from "../settings";
import { CX } from "../layout";

const STYLE = { fontFamily: "monospace", fontSize: "28px", color: "#ffffff" };

export class SettingsScene extends Phaser.Scene {
  constructor() {
    super("Settings");
  }

  create() {
    this.add
      .text(CX, 140, "SETTINGS", {
        ...STYLE,
        fontSize: "48px",
        color: "#c9a7ff",
      })
      .setOrigin(0.5);

    this.volumeRow(300, "Music", "music");
    this.volumeRow(380, "SFX", "sfx");

    const s = getSettings();
    const label = (): string => (s.muted ? "Sound: OFF" : "Sound: ON");
    const mute = button(this, CX, 500, label(), () => {
      s.muted = !s.muted;
      mute.setText(label());
      applyVolumes();
      saveSettings();
    });

    button(this, CX, 640, "Back", () => this.scene.start("Title"));
    this.input.keyboard!.once("keydown-ESC", () => this.scene.start("Title"));
  }

  private volumeRow(y: number, name: string, key: "music" | "sfx") {
    const s = getSettings();
    this.add.text(30, y, name, STYLE).setOrigin(0, 0.5);
    const value = this.add.text(340, y, "", STYLE).setOrigin(0.5);
    const show = (): void => {
      value.setText(`${Math.round(s[key] * 100)}%`);
    };
    const change = (delta: number): void => {
      s[key] = Math.min(1, Math.max(0, Math.round((s[key] + delta) * 10) / 10));
      show();
      applyVolumes();
      saveSettings();
      if (key === "sfx") playSfx("cast");
    };
    button(this, 250, y, "-", () => change(-0.1));
    button(this, 430, y, "+", () => change(0.1));
    show();
  }
}
