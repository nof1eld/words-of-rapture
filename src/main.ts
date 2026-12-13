import Phaser from "phaser";
import "./style.css";
import { GAME_H, GAME_W } from "./game/layout";
import { BootScene } from "./game/scenes/BootScene";
import { TitleScene } from "./game/scenes/TitleScene";
import { SettingsScene } from "./game/scenes/SettingsScene";
import { GameScene } from "./game/scenes/GameScene";
import { DeathScene } from "./game/scenes/DeathScene";
import { EndingScene } from "./game/scenes/EndingScene";
import { PauseScene } from "./game/scenes/PauseScene";

new Phaser.Game({
  type: Phaser.AUTO,
  width: GAME_W,
  height: GAME_H,
  parent: "app",
  backgroundColor: "#1a1a2e",
  pixelArt: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [
    BootScene,
    TitleScene,
    SettingsScene,
    GameScene,
    DeathScene,
    EndingScene,
    PauseScene,
  ],
});
