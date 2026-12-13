import Phaser from "phaser";
import { button } from "../ui";
import { CX, GAME_H } from "../layout";
import { startMusic } from "../audio";

export class TitleScene extends Phaser.Scene {
  constructor() {
    super("Title");
  }
  create() {
    startMusic();
    this.add
      .text(CX, 260, "RAPTURE", {
        fontFamily: "monospace",
        fontSize: "72px",
        color: "#c9a7ff",
      })
      .setOrigin(0.5);
    this.add
      .text(CX, 335, "A typing spell-battle", {
        fontFamily: "monospace",
        fontSize: "22px",
        color: "#9fb3ff",
      })
      .setOrigin(0.5);
    button(this, CX, 520, "Play", () => this.scene.start("Game"));
    button(this, CX, 610, "Settings", () => this.scene.start("Settings"));
    this.add
      .text(CX, GAME_H - 60, "Press Enter to play", {
        fontFamily: "monospace",
        fontSize: "16px",
        color: "#777799",
      })
      .setOrigin(0.5);
    this.input.keyboard!.once("keydown-ENTER", () => this.scene.start("Game"));
  }
}
