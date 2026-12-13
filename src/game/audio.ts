import { getSettings } from "./settings";

export type Sfx = "cast" | "hit" | "kill" | "damage" | "miss";

let ctx: AudioContext | null = null;
let musicGain: GainNode | null = null;

let musicBuffer: AudioBuffer | null = null;
let musicSource: AudioBufferSourceNode | null = null;
let musicLoadPromise: Promise<AudioBuffer | null> | null = null;
let musicRequested = false;

function ensure(): AudioContext | null {
  if (!ctx) {
    try {
      ctx = new AudioContext();
    } catch {
      return null;
    }
    musicGain = ctx.createGain();
    musicGain.connect(ctx.destination);
    applyVolumes();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export function applyVolumes(): void {
  if (!musicGain) return;
  const s = getSettings();
  musicGain.gain.value = s.muted ? 0 : s.music * 0.3;
}

function note(
  freq: number,
  dur: number,
  type: OscillatorType,
  vol: number,
  dest: AudioNode,
  slideTo?: number,
): void {
  const c = ctx;
  if (!c || vol <= 0) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g);
  g.connect(dest);
  osc.start(t);
  osc.stop(t + dur);
}

export function playSfx(name: Sfx): void {
  const s = getSettings();
  if (s.muted || s.sfx <= 0) return;
  const c = ensure();
  if (!c) return;
  const v = s.sfx;
  const out = c.destination;
  switch (name) {
    case "cast":
      note(520, 0.15, "square", 0.12 * v, out, 900);
      break;
    case "hit":
      note(220, 0.12, "sawtooth", 0.18 * v, out, 80);
      break;
    case "kill":
      note(330, 0.25, "triangle", 0.25 * v, out, 60);
      break;
    case "damage":
      note(160, 0.3, "sawtooth", 0.3 * v, out, 50);
      break;
    case "miss":
      note(120, 0.05, "square", 0.06 * v, out);
      break;
  }
}

async function loadMusic(): Promise<AudioBuffer | null> {
  if (musicBuffer) return musicBuffer;
  if (!musicLoadPromise) {
    musicLoadPromise = (async () => {
      const c = ctx;
      if (!c) return null;
      const response = await fetch("assets/music/dark-ambient.ogg");
      if (!response.ok) return null;
      const data = await response.arrayBuffer();
      const buffer = await c.decodeAudioData(data);
      musicBuffer = buffer;
      return buffer;
    })();
  }
  return musicLoadPromise;
}

export function startMusic(): void {
  const c = ensure();
  if (!c) return;
  if (musicSource) {
    applyVolumes();
    return;
  }
  musicRequested = true;
  void loadMusic().then((buffer) => {
    if (!buffer || !musicRequested || musicSource) return;
    const source = c.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(musicGain!);
    source.start(0);
    musicSource = source;
  });
}

export function stopMusic(): void {
  musicRequested = false;
  if (musicGain) musicGain.gain.value = 0;
}
