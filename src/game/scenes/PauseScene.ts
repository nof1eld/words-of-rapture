import Phaser from "phaser";
import { button } from "../ui";
import { CX, GAME_H, GAME_W } from "../layout";

export class PauseScene extends Phaser.Scene {
  constructor() {
    super("Pause");
  }

  create() {
    this.add.rectangle(CX, GAME_H / 2, GAME_W, GAME_H, 0x000000, 0.65);
    this.add
      .text(CX, 260, "PAUSED", {
        fontFamily: "monospace",
        fontSize: "56px",
        color: "#c9a7ff",
      })
      .setOrigin(0.5);
    button(this, CX, 440, "Resume", () => this.resumeGame());
    button(this, CX, 530, "Restart", () => this.scene.start("Game"));
    button(this, CX, 620, "Quit to title", () => {
      this.scene.stop("Game");
      this.scene.start("Title");
    });
    this.add
      .text(CX, GAME_H - 60, "Tab or Esc to resume", {
        fontFamily: "monospace",
        fontSize: "16px",
        color: "#777799",
      })
      .setOrigin(0.5);

    // Short delay so the key press that opened this screen cannot close it at once
    this.time.delayedCall(150, () => {
      const kb = this.input.keyboard;
      if (!kb) return;
      const onKey = (e: KeyboardEvent): void => {
        if (!e.repeat) this.resumeGame();
      };
      kb.on("keydown-TAB", onKey);
      kb.on("keydown-ESC", onKey);
      this.events.once("shutdown", () => {
        kb.off("keydown-TAB", onKey);
        kb.off("keydown-ESC", onKey);
      });
    });
  }

  private resumeGame(): void {
    this.scene.resume("Game");
    this.scene.stop();
  }
}
