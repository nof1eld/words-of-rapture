# AGENTS.md: Rapture

2D fantasy typing game (ZType-like) for a game jam. Wizard types words to kill monsters.
Hard constraints: max 4 min playtime, loop Tutorial -> Main Challenge (3 waves + orc boss) -> Ending,
plus Title, Death and Settings screens. Ships as a static build on itch.io.

## Commands

- Dev: `npm run dev`
- Tests: `npx vitest run`
- Build: `npm run build` (must pass before you finish any task)

## Rules

- `src/core/` must NEVER import Phaser. It holds pure logic (TypingEngine, WaveManager,
  WordBank, config) and must stay unit-testable.
- Phaser code lives only in `src/game/`. Scenes are Boot, Title, Game, Death, Ending.
  Phases (tutorial/waves/boss) run inside GameScene via WaveManager, not as separate scenes.
- Menus and HUD are Phaser text/graphics. Do not add React, Next.js, Tailwind or a backend.
- Enemy stats, wave timings and word lengths live in `src/core/config.ts`.
  Never hardcode them in scenes.
- Words are lowercase a-z only (no spaces, hyphens, apostrophes).
- A wrong key must never reset typing progress.
- Strict TypeScript, no `any`.
- Placeholder art is colored shapes. Do not add or download assets unless asked.
- Every scene that registers listeners must remove them on `shutdown`, or retries
  duplicate key handling.
- Add or update vitest tests for any change in `src/core/`.
- Audio is WebAudio in src/game/audio.ts. Music is public/assets/music/dark-ambient.ogg; SFX remain procedural.
- Visual themes are data in `src/game/themes.ts`. Scenes must read the active dungeon theme and never hardcode tileset keys or tints.
- Pause: Tab, the "II" button and window blur call GameScene.pauseGame(), which pauses "Game" and launches the "Pause" overlay scene. All pause/resume/restart/quit logic lives in PauseScene.
- Game size is portrait 560x960, defined only in `src/game/layout.ts` (GAME_W, GAME_H, CX). Never hardcode 960, 560 or 480 in scenes; use those constants.
- The wizard sprite sheet (public/assets/wizard/wizard.png) is licensed: never commit it to a public repository. Its layout (48x48 frames, 4 columns, 18 rows) is documented in src/game/entities/Wizard.ts.
- The skeleton sheets (public/assets/skeletons) are licensed: never commit them to a public repository. Enemy visuals are data in src/game/entities/Enemy.ts (enemy kind -> sprite variants, scale, tint). Enemy kinds in config.ts are the monster types (stats are per monster). Each wave in WAVES is a weighted pool of kinds, so every wave mixes monsters.
- The monster sheets (public/assets/monsters) are licensed: never commit them to a public repository.

## Scope

Do only what the task asks. No refactors, renames or extra features.
Currently out of scope: real sprites.
