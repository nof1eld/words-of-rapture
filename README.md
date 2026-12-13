# Words of Rapture

Words of Rapture is a 2D fantasy typing game built with TypeScript, Vite, and Phaser.

## Requirements

- Node.js 18 or newer
- npm

## Download and Run

1. Download or clone this repository:

   ```bash
   git clone https://github.com/nof1eld/words-of-rapture.git
   cd words-of-rapture
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open the local URL printed by Vite, usually `http://localhost:5173`.

## Licensed Assets

The GitHub repository intentionally excludes licensed wizard, skeleton, and monster sprite sheets. Without them, the enemy and wizard sprites may not appear.

Place the required licensed files locally at:

```text
public/assets/wizard/wizard.png
public/assets/skeletons/skeleton-normal.png
public/assets/skeletons/skeleton-sword.png
public/assets/skeletons/skeleton-bow.png
public/assets/skeletons/skeleton-shield.png
public/assets/monsters/slime.png
public/assets/monsters/sporeling.png
```

The dungeon theme and music are included:

```text
public/assets/dungeon/dungeon.png
public/assets/music/dark-ambient.ogg
```

## Tests

```bash
npx vitest run
```

## Production Build

```bash
npm run build
```

The static production output is written to `dist/`.
