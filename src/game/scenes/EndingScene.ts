import Phaser from "phaser";
import { button } from "../ui";
import { updateBest } from "../storage";
import { CX } from "../layout";

interface EndingData {
  victory: boolean;
  timedOut: boolean;
  score: number;
  accuracy: number; // percent
  wpm: number;
}

export class EndingScene extends Phaser.Scene {
  private result: EndingData = {
    victory: false,
    timedOut: false,
    score: 0,
    accuracy: 0,
    wpm: 0,
  };

  constructor() {
    super("Ending");
  }
  init(data: EndingData) {
    this.result = data;
  }
  create() {
    const r = this.result;
    const best = updateBest(r.score);
    this.add
      .text(CX, 200, r.victory ? "VICTORY" : "TIME'S UP", {
        fontFamily: "monospace",
        fontSize: "56px",
        color: r.victory ? "#ffd34d" : "#ff9966",
      })
      .setOrigin(0.5);
    this.add
      .text(
        CX,
        420,
        `Score ${r.score}\nAccuracy ${r.accuracy}%\nWPM ${r.wpm}\nBest ${best}`,
        {
          fontFamily: "monospace",
          fontSize: "26px",
          color: "#ffffff",
          align: "center",
        },
      )
      .setOrigin(0.5);
    button(this, CX, 640, "Play again", () => this.scene.start("Game"));
    button(this, CX, 730, "Title", () => this.scene.start("Title"));
    this.input.keyboard!.once("keydown-ENTER", () => this.scene.start("Game"));
  }
}
