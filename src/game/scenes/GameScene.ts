import Phaser from "phaser";
import { GAME_H, GAME_W } from "../layout";
import { buildBackground } from "../background";
import { getTheme } from "../themes";
import { TypingEngine } from "../../core/TypingEngine";
import { randomWord } from "../../core/WordBank";
import { WaveManager } from "../../core/WaveManager";
import {
  BOSS_WORDS,
  ENEMIES,
  MAX_RUN_MS,
  PHASE_LABEL,
  PLAYER_HP,
  type EnemyKind,
  type Phase,
} from "../../core/config";
import { playSfx, startMusic, stopMusic } from "../audio";
import {
  BOLT_FRAME,
  WIZARD_KEY,
  WIZARD_SCALE,
  Wizard,
} from "../entities/Wizard";
import {
  createEnemySprite,
  playEnemyDeath,
  playEnemyHurt,
  playEnemyHit,
} from "../entities/Enemy";

const W = GAME_W;
const WIZARD_Y = GAME_H - 120;
const STYLE = { fontFamily: "monospace", fontSize: "20px", color: "#ffffff" };

interface Monster {
  id: number;
  kind: EnemyKind;
  body: Phaser.GameObjects.Sprite;
  rest: Phaser.GameObjects.Text; // full word (white)
  typed: Phaser.GameObjects.Text; // typed part (yellow), drawn on top
  speed: number;
  stunUntil: number;
  wordsDone: number;
}

export class GameScene extends Phaser.Scene {
  private monsters = new Map<number, Monster>();
  private engine!: TypingEngine;
  private waves!: WaveManager;
  private wizard!: Phaser.GameObjects.Sprite;
  private hero!: Wizard;
  private hud!: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;
  private nextId = 1;
  private hp = PLAYER_HP;
  private score = 0;
  private waveStartScore = 0;
  private ended = false;
  private keyHandler = (e: KeyboardEvent): void => this.onKey(e);

  constructor() {
    super("Game");
  }

  create() {
    this.monsters.clear();
    this.nextId = 1;
    this.hp = PLAYER_HP;
    this.score = 0;
    this.waveStartScore = 0;
    this.ended = false;

    this.setupTheme();
    this.hero = new Wizard(this, W / 2, WIZARD_Y);
    this.wizard = this.hero.sprite;
    this.hud = this.add
      .text(16, 12, "", { ...STYLE, fontSize: "18px" })
      .setDepth(200);
    this.hint = this.add
      .text(
        W / 2,
        70,
        "Type the word to cast a spell.\nEsc cancels your target. Tab pauses.",
        {
          ...STYLE,
          color: "#9fb3ff",
          align: "center",
        },
      )
      .setOrigin(0.5)
      .setDepth(200);

    this.engine = new TypingEngine((id) => {
      const m = this.monsters.get(id);
      return m
        ? Phaser.Math.Distance.Between(
            m.body.x,
            m.body.y,
            this.wizard.x,
            this.wizard.y,
          )
        : Infinity;
    });

    this.waves = new WaveManager({
      onPhase: (p) => this.onPhase(p),
      onSpawn: (k) => this.spawn(k),
    });

    this.input.keyboard!.on("keydown", this.keyHandler);
    this.events.once("shutdown", () => {
      this.input.keyboard?.off("keydown", this.keyHandler);
      stopMusic();
    });

    startMusic();
    this.updateHud();
    this.waves.start();
    this.setupPause();
  }

  update(_time: number, delta: number) {
    if (this.ended) return;
    this.waves.update(delta);
    if (this.ended) return;

    const dt = delta / 1000;
    for (const m of [...this.monsters.values()]) {
      if (this.time.now >= m.stunUntil) m.body.y += m.speed * dt;
      const labelY = m.body.y + 14;
      m.rest.y = labelY;
      m.typed.y = labelY;
      if (m.body.y >= WIZARD_Y - 20) {
        this.reachWizard(m);
        if (this.ended) return;
      }
    }
    if (this.waves.phase === "wave3" && this.monsters.size === 0) {
      this.waves.notifyArenaClear();
    }
    this.updateHud();
  }

  private onPhase(phase: Phase) {
    if (phase !== "tutorial") this.hint.setVisible(false);
    if (phase === "wave1" || phase === "wave2" || phase === "wave3") {
      const waveNumber = Number(phase.slice(-1));
      const message = waveNumber === 1
        ? `WAVE ${waveNumber}/3  •  BEGIN`
        : `WAVE ${waveNumber}/3  •  LAST WAVE +${this.score - this.waveStartScore}`;
      this.showWaveMessage(message);
      this.waveStartScore = this.score;
    }
    if (phase === "boss") this.clearMonsters();
    if (phase === "ending") this.finishRun(this.waves.victory);
  }

  private showWaveMessage(message: string): void {
    const toast = this.add
      .text(W / 2, GAME_H * 0.43, message, {
        fontFamily: "monospace",
        fontSize: "23px",
        color: "#ffe3a8",
        backgroundColor: "#171128dd",
        padding: { x: 18, y: 12 },
        stroke: "#8058a5",
        strokeThickness: 1,
      })
      .setOrigin(0.5)
      .setDepth(250)
      .setAlpha(0);
    this.tweens.add({
      targets: toast,
      alpha: 1,
      duration: 160,
      yoyo: true,
      hold: 1250,
      onComplete: () => toast.destroy(),
    });
  }

  private spawn(kind: EnemyKind) {
    if (this.ended) return;
    const def = ENEMIES[kind];
    const used = new Set(
      [...this.monsters.values()].map((m) => m.rest.text[0]),
    );
    const word = randomWord(used, def.minLen, def.maxLen);
    const x = kind === "orc" ? W / 2 : Phaser.Math.Between(110, W - 110);
    const id = this.nextId++;

    const body = createEnemySprite(this, kind, x, -20).setDepth(20);
    const rest = this.add
      .text(0, -50, "", STYLE)
      .setOrigin(0, 0.5)
      .setDepth(190);
    const typed = this.add
      .text(0, -50, "", { ...STYLE, color: "#ffd34d" })
      .setOrigin(0, 0.5)
      .setDepth(190);
    const speed = def.speed * Phaser.Math.FloatBetween(0.9, 1.1);

    const m: Monster = {
      id,
      kind,
      body,
      rest,
      typed,
      speed,
      stunUntil: 0,
      wordsDone: 0,
    };
    this.monsters.set(id, m);
    this.setWord(m, word);
  }

  private setWord(m: Monster, word: string) {
    m.rest.setText(word);
    m.typed.setText("");
    const x = m.body.x - m.rest.width / 2;
    m.rest.x = x;
    m.typed.x = x;
    this.engine.add(m.id, word);
  }

  private onKey(e: KeyboardEvent) {
    if (this.ended) return;
    if (e.key === "Escape") {
      const t = this.engine.locked;
      if (t) this.monsters.get(t.id)?.typed.setText("");
      this.engine.unlock();
      return;
    }

    const r = this.engine.press(e.key);
    switch (r.kind) {
      case "progress": {
        const m = this.monsters.get(r.id);
        if (m) {
          m.typed.setText(m.rest.text.slice(0, r.typed));
          this.cast(m, () => {});
        }
        break;
      }
      case "complete":
        this.onComplete(r.id);
        break;
      case "miss":
        this.cameras.main.shake(140, 0.009);
        playSfx("miss");
        break;
      default:
        break;
    }
  }

  private onComplete(id: number) {
    const m = this.monsters.get(id);
    if (!m) return;
    this.hint.setVisible(false);

    if (m.kind === "orc" && m.wordsDone + 1 < BOSS_WORDS) {
      // Boss survives: next word, same monster
      m.wordsDone++;
      this.score += 25;
      const def = ENEMIES.orc;
      this.setWord(m, randomWord(new Set(), def.minLen, def.maxLen));
      this.cast(m, () => {
        this.cameras.main.shake(120, 0.005);
        playEnemyHurt(m.body);
      });
      return;
    }

    // Monster dies (regular enemy, or last boss word)
    this.monsters.delete(id);
    m.rest.destroy();
    m.typed.destroy();
    const isBoss = m.kind === "orc";
    this.cast(m, () => {
      playEnemyDeath(m.body);
      playSfx("kill");
      if (this.ended) return;
      this.score += isBoss ? 100 : 10;
      if (isBoss) this.waves.finishBoss();
      else this.waves.notifyKill();
    });
  }

  private cast(m: Monster, onHit: () => void) {
    playSfx("cast");
    const tx = m.body.x;
    const ty = m.body.y - (m.body.getData("aim") as number);
    this.hero.cast(tx, ty);
    const bolt = this.add
      .sprite(this.wizard.x, this.wizard.y - 30, WIZARD_KEY, BOLT_FRAME)
      .setScale(WIZARD_SCALE);
    bolt.setRotation(Math.atan2(ty - bolt.y, tx - bolt.x) + Math.PI / 2);
    this.tweens.add({
      targets: bolt,
      x: tx,
      y: ty,
      duration: 700,
      onComplete: () => {
        bolt.destroy();
        this.impact(tx, ty);
        playSfx("hit");
        playEnemyHit(m.body);
        if (m.kind !== "orc") this.stunEnemy(m);
        onHit();
      },
    });
  }

  private impact(x: number, y: number): void {
    const fx = this.add.sprite(x, y, WIZARD_KEY).setScale(WIZARD_SCALE);
    fx.play("wizard-impact");
    fx.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => fx.destroy());
  }

  private stunEnemy(m: Monster, durationMs = 300): void {
    m.stunUntil = this.time.now + durationMs;
  }

  private reachWizard(m: Monster) {
    this.removeMonster(m);
    if (this.waves.phase === "tutorial") {
      this.waves.notifyTutorialMiss(); // no damage in the tutorial
      return;
    }
    this.hp = m.kind === "orc" ? 0 : this.hp - 1;
    playSfx("damage");
    this.hero.hurt();
    this.cameras.main.shake(200, 0.01);
    this.updateHud();
    if (this.hp <= 0) this.die();
  }

  private removeMonster(m: Monster) {
    this.engine.remove(m.id);
    this.monsters.delete(m.id);
    m.body.destroy();
    m.rest.destroy();
    m.typed.destroy();
  }

  private clearMonsters() {
    for (const m of [...this.monsters.values()]) this.removeMonster(m);
  }

  private die() {
    if (this.ended) return;
    this.ended = true; // stops input and the wave logic; animations keep running
    stopMusic();
    this.hero.die(() => this.scene.start("Death", { score: this.score }));
  }

  private finishRun(victory: boolean) {
    if (this.ended) return;
    this.ended = true;
    const minutes = this.waves.elapsedMs / 60000;
    const wpm = minutes > 0 ? Math.round(this.engine.correct / 5 / minutes) : 0;
    this.scene.start("Ending", {
      victory,
      timedOut: this.waves.timedOut,
      score: this.score,
      accuracy: Math.round(this.engine.accuracy * 100),
      wpm,
    });
  }

  private setupTheme(): void {
    buildBackground(this, getTheme());
  }

  private setupPause(): void {
    const kb = this.input.keyboard!;
    kb.addCapture("TAB");
    const onTab = (): void => this.pauseGame();
    const onBlur = (): void => this.pauseGame();
    const onResume = (): void => startMusic(); // AUDIO
    kb.on("keydown-TAB", onTab);
    this.game.events.on(Phaser.Core.Events.BLUR, onBlur);
    this.events.on(Phaser.Scenes.Events.RESUME, onResume); // AUDIO

    this.add
      .text(W - 16, 12, "II", {
        fontFamily: "monospace",
        fontSize: "18px",
        color: "#ffffff",
        backgroundColor: "#2a2a4a",
        padding: { x: 10, y: 4 },
      })
      .setOrigin(1, 0)
      .setDepth(150)
      .setInteractive({ useHandCursor: true })
      .on("pointerdown", () => this.pauseGame());

    this.events.once("shutdown", () => {
      kb.removeCapture("TAB");
      kb.off("keydown-TAB", onTab);
      this.game.events.off(Phaser.Core.Events.BLUR, onBlur);
      this.events.off(Phaser.Scenes.Events.RESUME, onResume); // AUDIO
    });
  }

  private pauseGame(): void {
    if (this.ended || this.scene.isPaused()) return;
    stopMusic(); // AUDIO
    this.scene.launch("Pause");
    this.scene.pause();
  }

  private updateHud() {
    const left = Math.max(0, MAX_RUN_MS - this.waves.elapsedMs);
    const mm = Math.floor(left / 60000);
    const ss = Math.floor((left % 60000) / 1000);
    const time = `${mm}:${ss.toString().padStart(2, "0")}`;
    this.hud.setText(
      `HP ${this.hp}   Score ${this.score}   ${PHASE_LABEL[this.waves.phase]}   ${time}`,
    );
  }
}
