"use client";

// Tiny sound kit, synthesised with Web Audio: a soft tick for clicks, and
// 8-bit blips for the pixel games. Any of them can be a file instead, chosen
// in the studio's Settings along with the volume; those are only loaded once
// the sound is on.
//
// The record player (lib/music.ts) is the site's one sound switch: with it
// off — as it is until the browser lets the page start sound (usually the
// visitor's first tap or key) — nothing here plays either. Music shares this audio context.

import { type Effect, settings } from "@/lib/settings";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let unlocked = false;

// (1.5: effects sit clearly above the background music)
const loud = (volume: number) => (1.5 * volume) / 100;

// Create / resume the audio context on the first real interaction.
function unlock() {
  if (unlocked) return;
  unlocked = true;
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = loud(settings.sound.effects.volume);
  // A soft limiter so stacked effects (e.g. brick + milestone) never clip.
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -6;
  limiter.knee.value = 6;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.1;
  master.connect(limiter).connect(ctx.destination);
  if (ctx.state === "suspended") void ctx.resume();
}
/** The shared audio context (created on first use; call from a user gesture). */
export function audioContext() {
  unlock();
  if (ctx?.state === "suspended") void ctx.resume();
  return ctx as AudioContext;
}
if (typeof window !== "undefined") {
  const opts = { capture: true, passive: true } as const;
  const once = () => {
    unlock();
    window.removeEventListener("pointerdown", once, opts);
    window.removeEventListener("keydown", once, opts);
  };
  window.addEventListener("pointerdown", once, opts);
  window.addEventListener("keydown", once, opts);
}

type Tone = {
  type?: OscillatorType;
  from: number; // Hz
  to?: number; // Hz, glide target
  dur: number; // s
  gain: number;
  at?: number; // s from now
};

function tone({ type = "sine", from, to, dur, gain, at = 0 }: Tone) {
  if (!ctx || !master) return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  // Fast attack, exponential release: clicks without a pop.
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(gain, t + 0.005);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(env).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur: number, gain: number, cutoff: number) {
  if (!ctx || !master) return;
  const t = ctx.currentTime;
  const buf = ctx.createBuffer(
    1,
    Math.ceil(ctx.sampleRate * dur),
    ctx.sampleRate,
  );
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = cutoff;
  const env = ctx.createGain();
  env.gain.setValueAtTime(gain, t);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(env).connect(master);
  src.start(t);
}

// Air through a filter that sweeps from one cutoff to another: a whoosh.
function whoosh(dur: number, gain: number, from: number, to: number) {
  if (!ctx || !master) return;
  const t = ctx.currentTime;
  const buf = ctx.createBuffer(
    1,
    Math.ceil(ctx.sampleRate * dur),
    ctx.sampleRate,
  );
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 0.9;
  filter.frequency.setValueAtTime(from, t);
  filter.frequency.exponentialRampToValueAtTime(to, t + dur);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(gain, t + dur * 0.45);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(env).connect(master);
  src.start(t);
}

const SOUNDS: Record<Effect, () => void> = {
  // UI: barely-there, glassy.
  hover: () => tone({ from: 1760, dur: 0.05, gain: 0.025 }),
  click: () => {
    tone({ from: 660, to: 440, dur: 0.08, gain: 0.07 });
    tone({ from: 1320, dur: 0.04, gain: 0.03 });
  },
  // Work's strip under a finger: one detent of a wheel per project.
  scroll: () => {
    tone({ from: 1240, to: 620, dur: 0.045, gain: 0.07 });
    noise(0.02, 0.05, 3200);
  },
  // A Work cover opening out to the panel (or the next project coming in):
  // a rising whoosh under a soft two-note lift.
  open: () => {
    whoosh(0.6, 0.06, 400, 3200);
    tone({ from: 523, dur: 0.12, gain: 0.05 });
    tone({ from: 784, dur: 0.22, gain: 0.04, at: 0.09 });
  },
  // …and shrinking back into the strip: the same, falling.
  close: () => {
    whoosh(0.5, 0.05, 2800, 350);
    tone({ from: 784, dur: 0.1, gain: 0.04 });
    tone({ from: 523, dur: 0.18, gain: 0.045, at: 0.08 });
  },
  // Games: 8-bit, to match the pixel art.
  over: () => {
    tone({ type: "triangle", from: 392, to: 98, dur: 0.45, gain: 0.08 });
    tone({
      type: "square",
      from: 196,
      to: 65,
      dur: 0.35,
      gain: 0.02,
      at: 0.05,
    });
  },
  flap: () =>
    tone({ type: "square", from: 520, to: 820, dur: 0.06, gain: 0.025 }),
  point: () => {
    tone({ type: "square", from: 988, dur: 0.06, gain: 0.025 });
    tone({ type: "square", from: 1319, dur: 0.1, gain: 0.025, at: 0.06 });
  },
  milestone: () => {
    [784, 988, 1175, 1568].forEach((f, i) =>
      tone({ type: "square", from: f, dur: 0.06, gain: 0.02, at: i * 0.05 }),
    );
  },
  launch: () =>
    tone({ type: "square", from: 440, to: 880, dur: 0.1, gain: 0.025 }),
  paddle: () => tone({ type: "square", from: 330, dur: 0.06, gain: 0.03 }),
  brick: () => {
    tone({
      type: "square",
      from: 660 + Math.random() * 120,
      dur: 0.05,
      gain: 0.025,
    });
    noise(0.06, 0.03, 2400);
  },
  wall: () => tone({ type: "triangle", from: 220, dur: 0.04, gain: 0.04 }),
};

// --- Files -----------------------------------------------------------------

export async function decode(src: string, rate: number) {
  const res = await fetch(src);
  if (!res.ok) throw new Error(`${src}: ${res.status}`);
  return new OfflineAudioContext(1, 1, rate).decodeAudioData(
    await res.arrayBuffer(),
  );
}

/** Where a recording really starts and ends (files come with silence round
 *  them: a late click, a gap in a loop), and how loud it is: at its loudest
 *  moment, and on average. */
export function measure(b: AudioBuffer) {
  const all = Array.from({ length: b.numberOfChannels }, (_, c) =>
    b.getChannelData(c),
  );
  const heard = (i: number) => all.some((d) => Math.abs(d[i]) > 0.002);
  let from = 0;
  let to = b.length;
  while (from < to && !heard(from)) from++;
  while (to > from && !heard(to - 1)) to--;
  const block = Math.round(b.sampleRate * 0.05);
  const step = b.duration > 10 ? 8 : 1; // (a long one: a sample is enough)
  let peak = 0;
  let sum = 0;
  let blocks = 0;
  for (let i = from; i < to; i += block) {
    let power = 0;
    for (const d of all)
      for (let k = i; k < Math.min(i + block, to); k += step)
        power += d[k] * d[k];
    power *= step / block / all.length;
    peak = Math.max(peak, power);
    sum += power;
    blocks++;
  }
  return {
    from: from / b.sampleRate,
    to: to / b.sampleRate,
    peak: Math.sqrt(peak),
    mean: Math.sqrt(sum / (blocks || 1)),
  };
}

// How loud each of the sounds above is at its loudest (as `measure` has it):
// what a file in its place is brought to.
const LEVELS: Record<Effect, number> = {
  hover: 0.0053,
  click: 0.0181,
  scroll: 0.0131,
  open: 0.0155,
  close: 0.0145,
  launch: 0.009,
  paddle: 0.0082,
  wall: 0.006,
  brick: 0.0067,
  flap: 0.0069,
  point: 0.0088,
  milestone: 0.0057,
  over: 0.033,
};

type Recording = { buffer: AudioBuffer; from: number; gain: number };
const recording = async (name: Effect, src: string): Promise<Recording> => {
  const buffer = await decode(src, 44100);
  const { from, peak } = measure(buffer);
  if (!peak) throw new Error(`${src}: silent`);
  return { buffer, from, gain: LEVELS[name] / peak };
};
function start({ buffer, from, gain }: Recording) {
  if (!ctx || !master) return;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const level = ctx.createGain();
  level.gain.value = gain;
  src.connect(level).connect(master);
  src.start(0, from);
}

const FILES = settings.sound.effects.files ?? {};
// (null: on its way, and quiet till then)
const own: Partial<Record<Effect, Recording | null>> = {};
/** Fetches the files, the first time the sound goes on (lib/music.ts). One
 *  that can't be had leaves its place to the sound made in code. */
export function loadEffects() {
  for (const [name, src] of Object.entries(FILES) as [Effect, string][]) {
    if (name in own) continue;
    own[name] = null;
    recording(name, src).then(
      (r) => (own[name] = r),
      () => (own[name] = undefined),
    );
  }
}

// Read straight from the music's shared state (lib/music.ts imports this
// file, so it can't be imported back).
const switchedOn = () =>
  (globalThis as typeof globalThis & { __tune?: { playing: boolean } }).__tune
    ?.playing === true;

export function play(name: Effect) {
  if (!unlocked || !switchedOn()) return;
  const r = own[name];
  if (r) start(r);
  else if (r === undefined) SOUNDS[name]();
}

/** The studio's: an effect as the site would play it, with this file and at
 *  this volume. */
export async function tryEffect(
  name: Effect,
  src: string | undefined,
  volume: number,
) {
  audioContext();
  const r = src && (await recording(name, src));
  if (master) master.gain.value = loud(volume);
  if (r) start(r);
  else SOUNDS[name]();
}
