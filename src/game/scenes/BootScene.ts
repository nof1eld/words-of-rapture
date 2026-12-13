import Phaser from "phaser";
import { THEMES } from "../themes";
import { createWizardAnims, loadWizard } from "../entities/Wizard";
import { createEnemyAnims, loadEnemies } from "../entities/Enemy";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("Boot");
  }

  preload() {
    loadWizard(this);
    loadEnemies(this);
    for (const t of THEMES) {
      this.load.spritesheet(t.sheet.key, t.sheet.path, {
        frameWidth: t.sheet.tile,
        frameHeight: t.sheet.tile,
      });
    }
  }

  create() {
    createWizardAnims(this);
    createEnemyAnims(this);
    this.scene.start("Title");
  }
}
