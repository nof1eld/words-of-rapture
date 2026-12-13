const KEY = "rapture_settings";

export interface Settings {
  music: number; // 0..1
  sfx: number; // 0..1
  muted: boolean;
}

const DEFAULTS: Settings = { music: 0.5, sfx: 0.7, muted: false };
let current: Settings | null = null;

function clamp01(v: unknown, fallback: number): number {
  return typeof v === "number" && Number.isFinite(v)
    ? Math.min(1, Math.max(0, v))
    : fallback;
}

export function getSettings(): Settings {
  if (current) return current;
  const loaded: Settings = { ...DEFAULTS };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<Settings>;
      loaded.music = clamp01(p.music, DEFAULTS.music);
      loaded.sfx = clamp01(p.sfx, DEFAULTS.sfx);
      loaded.muted = p.muted === true;
    }
  } catch {
    // storage unavailable or corrupted: use defaults
  }
  current = loaded;
  return current;
}

export function saveSettings(): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(getSettings()));
  } catch {
    // ignore
  }
}
