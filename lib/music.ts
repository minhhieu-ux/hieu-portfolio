"use client";

import { isDesktop } from "@/lib/screen";
import { settings } from "@/lib/settings";
import { audioContext, decode, loadEffects, measure } from "@/lib/sound";

// Background music for the record player in the sidebar: a short lo-fi loop
// composed in code — no audio files. 76 BPM, four bars over
// Fmaj7 → Em7 → Dm7 → Cmaj7: warm electric-piano chords, a round bass, a
// soft beat with a little swing and a sparse pentatonic melody with echo,
// all through a gentle low-pass. Clean on purpose: no vinyl crackle and no
// noise in the drums (it sounded like a broken speaker), and nothing under
// 60 Hz, which small ones rattle on.
//
// The loop is rendered once, off the page's thread, the first time it's
// switched on; then it's one buffer going round. So a busy page can't make
// it stutter or click, and playing it costs next to nothing.
//
// The studio's Settings can put a file in its place, and set the volume.

const BPM = 76;
const STEP = 60 / BPM / 4; // one 16th note, s
const STEPS_PER_BAR = 16;
const BARS = 4;
const LENGTH = STEP * STEPS_PER_BAR * BARS; // s
const TAIL = 4; // s left to ring at the end, folded back onto the start
const RATE = 44100;
const SWING = 0.18; // delay of every off-beat 16th, as a share of a step
const FILE_RATE = 32000; // a file's: enough for a background, a third less memory
// Kept low: background under the sound effects.
const loud = (volume: number) => (0.147 * volume) / 100;
// How loud the loop is on average (lib/sound.ts `measure`): a file is brought to it.
const LOOP_LEVEL = 0.075;

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

// Chords as MIDI notes; bass roots an octave or two below.
const CHORDS = [
  { notes: [53, 57, 60, 64], root: 41 }, // Fmaj7
  { notes: [52, 55, 59, 62], root: 40 }, // Em7
  { notes: [50, 53, 57, 60], root: 38 }, // Dm7
  { notes: [48, 52, 55, 59], root: 36 }, // Cmaj7
];
// Melody: [bar, step, midi] — C major pentatonic, deliberately sparse.
const MELODY: [number, number, number][] = [
  [0, 4, 76],
  [0, 7, 74],
  [0, 10, 72],
  [1, 2, 71],
  [1, 8, 74],
  [1, 12, 76],
  [2, 4, 77],
  [2, 6, 76],
  [2, 10, 74],
  [3, 0, 72],
  [3, 6, 79],
  [3, 12, 76],
];
// The beat per 16th step of a bar: kick, knock, tick.
const KICK = [0, 7, 10];
const KNOCK = [4, 12];
const TICK = [2, 6, 10, 14];

type Mix = {
  ctx: OfflineAudioContext;
  bus: BiquadFilterNode; // everything goes through the warm low-pass
  echo: GainNode; // send into the delay
};

// ── instruments ──────────────────────────────────────────────────────────
function keys(g: Mix, midi: number, t: number, dur: number, vel: number) {
  const { ctx } = g;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(vel, t + 0.015);
  env.gain.exponentialRampToValueAtTime(vel * 0.4, t + 0.4);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  // Electric-piano-ish: a sine plus a quiet, slightly detuned octave.
  for (const [mult, level, detune] of [
    [1, 1, -4],
    [2, 0.18, 5],
  ] as const) {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = hz(midi) * mult;
    osc.detune.value = detune;
    const lvl = ctx.createGain();
    lvl.gain.value = level;
    osc.connect(lvl).connect(env);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }
  env.connect(g.bus);
}

function bass(g: Mix, midi: number, t: number, dur: number) {
  const { ctx } = g;
  const osc = ctx.createOscillator();
  osc.type = "triangle";
  osc.frequency.value = hz(midi);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(0.32, t + 0.02);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(env).connect(g.bus);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function bell(g: Mix, midi: number, t: number) {
  const { ctx } = g;
  const osc = ctx.createOscillator();
  osc.type = "triangle";
  osc.frequency.value = hz(midi);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(0.07, t + 0.01);
  env.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
  osc.connect(env);
  env.connect(g.bus);
  env.connect(g.echo);
  osc.start(t);
  osc.stop(t + 1);
}

function kick(g: Mix, t: number) {
  const { ctx } = g;
  const osc = ctx.createOscillator();
  osc.frequency.setValueAtTime(110, t);
  osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(0.4, t + 0.008);
  env.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
  osc.connect(env).connect(g.bus);
  osc.start(t);
  osc.stop(t + 0.32);
}

// A short wooden tap, in place of a snare and hats made of noise.
function tap(g: Mix, t: number, from: number, to: number, vel: number) {
  const { ctx } = g;
  const osc = ctx.createOscillator();
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + 0.05);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(vel, t + 0.004);
  env.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  osc.connect(env).connect(g.bus);
  osc.start(t);
  osc.stop(t + 0.1);
}

function scheduleStep(g: Mix, s: number, t: number) {
  const bar = Math.floor(s / STEPS_PER_BAR) % BARS;
  const i = s % STEPS_PER_BAR;
  const chord = CHORDS[bar];

  if (i === 0) chord.notes.forEach((n) => keys(g, n, t, STEP * 14, 0.06));
  if (i === 10)
    chord.notes.slice(1).forEach((n) => keys(g, n + 12, t, STEP * 5, 0.025)); // soft stab
  if (i === 0 || i === 8) bass(g, chord.root, t, STEP * 7);
  if (i === 14) bass(g, chord.root + 7, t, STEP * 2);

  if (KICK.includes(i)) kick(g, t);
  if (KNOCK.includes(i)) tap(g, t, 420, 230, 0.13);
  if (TICK.includes(i)) tap(g, t, 1500, 1100, 0.018);

  for (const [b, st, n] of MELODY) if (b === bar && st === i) bell(g, n, t);
}

async function render(live: AudioContext): Promise<AudioBuffer> {
  const frames = Math.round(LENGTH * RATE);
  const ctx = new OfflineAudioContext(1, frames + TAIL * RATE, RATE);
  const floor = ctx.createBiquadFilter();
  floor.type = "highpass";
  floor.frequency.value = 60;
  floor.connect(ctx.destination);
  const bus = ctx.createBiquadFilter();
  bus.type = "lowpass";
  bus.frequency.value = 3200;
  bus.Q.value = 0.3;
  bus.connect(floor);

  // Echo: a soft feedback delay, darker on every repeat.
  const echo = ctx.createGain();
  echo.gain.value = 0.35;
  const delay = ctx.createDelay(1);
  delay.delayTime.value = STEP * 3;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.35;
  const dark = ctx.createBiquadFilter();
  dark.type = "lowpass";
  dark.frequency.value = 1800;
  echo.connect(delay).connect(dark).connect(feedback).connect(delay);
  dark.connect(bus);

  const g: Mix = { ctx, bus, echo };
  for (let s = 0; s < STEPS_PER_BAR * BARS; s++)
    scheduleStep(g, s, s * STEP + (s % 2 === 1 ? STEP * SWING : 0));

  // What still rings past the end goes under the start: the loop has no seam.
  const raw = (await ctx.startRendering()).getChannelData(0);
  const loop = live.createBuffer(1, frames, RATE);
  const d = loop.getChannelData(0);
  d.set(raw.subarray(0, frames));
  for (let i = frames; i < raw.length; i++) d[i - frames] += raw[i];
  return loop;
}

type Piece = {
  buffer: AudioBuffer;
  from: number; // s, the part that goes round
  to: number;
  gain: number; // brings it to the loop's loudness
};
async function load(ctx: AudioContext, src?: string): Promise<Piece> {
  if (src)
    try {
      let buffer = await decode(src, FILE_RATE);
      if (buffer.numberOfChannels > 1 && !isDesktop()) {
        // One channel on a phone: minutes of music are tens of MB. (Mixed off
        // the page's thread, like the loop)
        const mix = new OfflineAudioContext(1, buffer.length, FILE_RATE);
        const from = mix.createBufferSource();
        from.buffer = buffer;
        from.connect(mix.destination);
        from.start();
        buffer = await mix.startRendering();
      }
      const { from, to, mean } = measure(buffer);
      if (mean)
        return { buffer, from, to, gain: Math.min(3, LOOP_LEVEL / mean) };
    } catch {} // (not to be had: the loop, then)
  const buffer = await render(ctx);
  return { buffer, from: 0, to: buffer.duration, gain: 1 };
}
function playerOf(ctx: AudioContext, { buffer, from, to }: Piece) {
  const player = ctx.createBufferSource();
  player.buffer = buffer;
  player.loop = true;
  player.loopStart = from;
  player.loopEnd = to;
  player.start(0, from);
  return player;
}

type Graph = {
  ctx: AudioContext;
  out: GainNode; // music volume / fades
  piece: Piece | null; // once it's ready
  player: AudioBufferSourceNode | null; // while it sounds
};

// All playback state lives in ONE object on the page (globalThis), never in
// this module's own variables. If the module is ever loaded twice (a hot
// reload while developing keeps older copies alive inside components that
// imported them), every copy still drives the same single sound, so the disc
// and the music can't drift apart.
type State = {
  graph: Graph | null;
  playing: boolean; // the visitor's choice; what the disc shows
  away: boolean; // the tab / window isn't in front
  stopTimer: number | null; // stops the player after a fade-out
  listeners: Set<() => void>;
  watching: boolean;
  held: boolean; // a game is running: music silent, the disc stays on
  resumeTimer: number | null;
  disarm?: (() => void) | null; // stops waiting to switch on by itself
};
const S: State = ((
  globalThis as typeof globalThis & { __tune?: State }
).__tune ??= {
  graph: null,
  playing: false,
  away: false,
  stopTimer: null,
  listeners: new Set(),
  watching: false,
  held: false,
  resumeTimer: null,
});

export const isPlaying = () => S.playing;
export function onMusicChange(fn: () => void) {
  S.listeners.add(fn);
  return () => {
    S.listeners.delete(fn);
  };
}
const notify = () => S.listeners.forEach((fn) => fn());

function build(): Graph {
  const ctx = audioContext();
  const out = ctx.createGain();
  out.gain.value = 0;
  out.connect(ctx.destination);
  const g: Graph = { ctx, out, piece: null, player: null };
  const { src, volume } = settings.sound.music;
  if (!volume) return g;
  load(ctx, src).then(
    (piece) => {
      g.piece = piece;
      if (audible()) startSound();
    },
    () => {}, // no music then; the other sounds still work
  );
  return g;
}

const FADE_IN = 1.6; // s, from silence to full
const FADE_OUT = 1.4; // s, from full to silence

/** Glide the music volume from wherever it is now to `target`. */
function fadeTo(target: number, dur: number) {
  if (!S.graph) return;
  const { ctx, out } = S.graph;
  const t = ctx.currentTime;
  const g = out.gain;
  if (typeof g.cancelAndHoldAtTime === "function") g.cancelAndHoldAtTime(t);
  else {
    const now = g.value;
    g.cancelScheduledValues(t);
    g.setValueAtTime(now, t);
  }
  g.linearRampToValueAtTime(target, t + dur);
}

function startSound() {
  const g = S.graph;
  if (!g?.piece) return; // it starts once it's ready (build)
  // Coming back during a fade-out: it's still going, just turn it up.
  if (S.stopTimer !== null) window.clearTimeout(S.stopTimer);
  S.stopTimer = null;
  if (!g.player) {
    g.player = playerOf(g.ctx, g.piece);
    g.player.connect(g.out);
  }
  fadeTo(loud(settings.sound.music.volume) * g.piece.gain, FADE_IN);
}

function stopSound() {
  if (!S.graph) return;
  fadeTo(0, FADE_OUT);
  if (S.stopTimer !== null) window.clearTimeout(S.stopTimer);
  S.stopTimer = window.setTimeout(
    () => {
      S.stopTimer = null;
      S.graph?.player?.stop();
      S.graph?.player?.disconnect();
      if (S.graph) S.graph.player = null;
    },
    FADE_OUT * 1000 + 100,
  );
}

// The music only sounds while the visitor is on the site: leaving the tab
// or the window fades it out, coming back fades it in again.
const isAway = () =>
  document.visibilityState === "hidden" || !document.hasFocus();
function watchAttention() {
  if (S.watching) return;
  S.watching = true;
  const update = () => {
    const away = isAway();
    if (away === S.away) return;
    S.away = away;
    if (S.playing) sync();
  };
  document.addEventListener("visibilitychange", update);
  window.addEventListener("blur", update);
  window.addEventListener("focus", update);
}

// Heard only when the disc is on, the visitor is here and no game is running.
const audible = () => S.playing && !S.away && !S.held;
function sync() {
  if (audible()) startSound();
  else stopSound();
}

/** Turn the sound on (the disc). Fades in. */
export function playMusic() {
  if (S.playing) return;
  S.graph ??= build();
  loadEffects();
  watchAttention();
  S.playing = true;
  S.away = isAway();
  sync();
  notify();
}

/** Fade out, then stop. Always silences, whatever the state says. */
export function pauseMusic() {
  const was = S.playing;
  S.playing = false;
  stopSound();
  if (was) notify();
}

// Games silence the music while they run; the disc stays on, so the game's
// own sounds still play. It fades back in a moment after the run ends. The
// wait keeps a quick retry from flicking it on and off.
const RESUME_AFTER = 1.5; // s after game over

function cancelResume() {
  if (S.resumeTimer !== null) window.clearTimeout(S.resumeTimer);
  S.resumeTimer = null;
}

export function holdMusic(hold: boolean) {
  cancelResume();
  if (hold) {
    S.held = true;
    stopSound();
    return;
  }
  if (!S.held) return;
  S.resumeTimer = window.setTimeout(() => {
    S.resumeTimer = null;
    S.held = false;
    if (audible()) startSound();
  }, RESUME_AFTER * 1000);
}

/** The disc: the site's one sound switch. Turning it on mid-game plays the music too. */
export function toggleMusic() {
  cancelResume();
  S.disarm?.(); // the visitor has chosen: no switching on by itself
  try {
    localStorage.setItem(CHOICE, S.playing ? "off" : "on");
  } catch {}
  if (S.playing) pauseMusic();
  else {
    S.held = false;
    playMusic();
  }
}

const CHOICE = "sound"; // "off" once the visitor has switched it off
const GESTURES = ["pointerup", "touchend", "click", "keydown"] as const;
const SWITCH = '[aria-label="Sound and music"]';

/** On by default, as far as the browser allows: straight away if it lets
 *  pages start sound, otherwise from the visitor's first tap, click or key —
 *  never before. A visitor who switched it off finds it off next time. */
export function autoMusic() {
  if (S.playing || S.disarm) return;
  try {
    if (localStorage.getItem(CHOICE) === "off") return;
  } catch {}
  const ctx = audioContext();
  const start = () => {
    if (!S.disarm || ctx.state !== "running") return;
    S.disarm();
    playMusic();
  };
  // Not every touch counts for the browser (a scroll doesn't): keep
  // listening until one has really set the sound going.
  const onGesture = (e: Event) => {
    // The switch itself does its own turning on.
    if (e.target instanceof Element && e.target.closest(SWITCH)) return;
    void ctx.resume().then(start, () => {});
  };
  const opts = { capture: true, passive: true } as const;
  GESTURES.forEach((g) => window.addEventListener(g, onGesture, opts));
  ctx.addEventListener("statechange", start);
  S.disarm = () => {
    S.disarm = null;
    GESTURES.forEach((g) => window.removeEventListener(g, onGesture, opts));
    ctx.removeEventListener("statechange", start);
  };
  start();
}

/** The studio's: the music as the site would play it, with this file and at
 *  this volume, until it's stopped. */
export async function tryMusic(src: string | undefined, volume: number) {
  const ctx = audioContext();
  const piece = await load(ctx, src);
  const out = ctx.createGain();
  const at = (v: number) => loud(v) * piece.gain;
  out.gain.value = at(volume);
  const player = playerOf(ctx, piece);
  player.connect(out).connect(ctx.destination);
  return {
    volume: (v: number) =>
      out.gain.setTargetAtTime(at(v), ctx.currentTime, 0.03),
    stop: () => {
      player.stop();
      out.disconnect();
    },
  };
}
