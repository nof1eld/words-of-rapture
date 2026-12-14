import { getSettings } from "./settings";

export type Sfx = "cast" | "hit" | "kill" | "damage" | "miss";

const HIT_SOUND_PATH = "assets/sfx/hit-sound.ogg";
const CAST_SOUND_PATH = "assets/sfx/spell-fire.ogg";

let ctx: AudioContext | null = null;
let musicGain: GainNode | null = null;

let musicBuffer: AudioBuffer | null = null;
let musicSource: AudioBufferSourceNode | null = null;
let musicLoadPromise: Promise<AudioBuffer | null> | null = null;
let musicRequested = false;
let hitBuffer: AudioBuffer | null = null;
let hitLoadPromise: Promise<AudioBuffer | null> | null = null;
let pendingHitCount = 0;
let castBuffer: AudioBuffer | null = null;
let castLoadPromise: Promise<AudioBuffer | null> | null = null;
let pendingCastCount = 0;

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
  if (name === "hit") {
    playAssetSfx(c, HIT_SOUND_PATH, hitBuffer, hitLoadPromise, pendingHitCount, () => pendingHitCount, (buffer, promise, count) => {
      hitBuffer = buffer;
      hitLoadPromise = promise;
      pendingHitCount = count;
    }, v);
    return;
  }
  if (name === "cast") {
    playAssetSfx(c, CAST_SOUND_PATH, castBuffer, castLoadPromise, pendingCastCount, () => pendingCastCount, (buffer, promise, count) => {
      castBuffer = buffer;
      castLoadPromise = promise;
      pendingCastCount = count;
    }, v);
    return;
  }
  switch (name) {
    case "kill":
      note(330, 0.25, "triangle", 0.25 * v, out, 60);
      break;
    case "damage":
      note(160, 0.3, "sawtooth", 0.3 * v, out, 50);
      break;
    case "miss":
      note(260, 0.12, "square", 0.2 * v, out, 110);
      break;
  }
}

function playAssetSfx(
  c: AudioContext,
  path: string,
  buffer: AudioBuffer | null,
  loadPromise: Promise<AudioBuffer | null> | null,
  pendingCount: number,
  getPendingCount: () => number,
  update: (buffer: AudioBuffer | null, promise: Promise<AudioBuffer | null> | null, count: number) => void,
  volume: number,
): void {
  if (buffer) {
    playBuffer(c, buffer, volume);
    return;
  }
  const queued = pendingCount + 1;
  update(null, loadPromise, queued);
  if (loadPromise) return;
  const promise = fetch(path)
    .then((response) => (response.ok ? response.arrayBuffer() : null))
    .then((data) => (data ? c.decodeAudioData(data) : null))
    .then((decoded) => {
      const pending = getPendingCount();
      update(decoded, promise, 0);
      if (decoded) {
        for (let i = 0; i < pending; i++) playBuffer(c, decoded, getSettings().sfx);
      }
      return decoded;
    })
    .catch(() => {
      update(null, null, 0);
      return null;
    });
  update(null, promise, queued);
}

function playBuffer(c: AudioContext, buffer: AudioBuffer, volume: number): void {
  if (volume <= 0 || getSettings().muted) return;
  const source = c.createBufferSource();
  const gain = c.createGain();
  source.buffer = buffer;
  gain.gain.value = volume;
  source.connect(gain);
  gain.connect(c.destination);
  source.start(0);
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
