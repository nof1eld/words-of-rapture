import Phaser from "phaser";
import { button } from "../ui";
import { updateBest } from "../storage";
import { CX } from "../layout";

export class DeathScene extends Phaser.Scene {
  private score = 0;

  constructor() {
    super("Death");
  }
  init(data: { score: number }) {
    this.score = data.score;
  }
  create() {
    const best = updateBest(this.score);
    this.add
      .text(CX, 240, "YOU FELL", {
        fontFamily: "monospace",
        fontSize: "56px",
        color: "#ff5566",
      })
      .setOrigin(0.5);
    this.add
      .text(CX, 400, `Score ${this.score}\nBest ${best}`, {
        fontFamily: "monospace",
        fontSize: "26px",
        color: "#ffffff",
        align: "center",
      })
      .setOrigin(0.5);
    button(this, CX, 580, "Retry", () => this.scene.start("Game"));
    button(this, CX, 670, "Title", () => this.scene.start("Title"));
    this.input.keyboard!.once("keydown-ENTER", () => this.scene.start("Game"));
  }
}
