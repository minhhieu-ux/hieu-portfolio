"use client";

import { audioContext } from "@/lib/sound";

// Background music for the record player in the sidebar: a short lo-fi loop
// composed in code — no audio files. 76 BPM, four bars over
// Fmaj7 → Em7 → Dm7 → Cmaj7: warm electric-piano chords, a round bass, soft
// drums with a little swing, a sparse pentatonic melody with echo, and
// vinyl crackle, all through a gentle low-pass for that worn-tape feel.
//
// Scheduled ahead with the Web Audio clock (the usual lookahead pattern),
// so timing stays tight even if the page is busy.

const BPM = 76;
const STEP = 60 / BPM / 4; // one 16th note, s
const STEPS_PER_BAR = 16;
const BARS = 4;
const SWING = 0.18; // delay of every off-beat 16th, as a share of a step
const LOOKAHEAD = 0.25; // s scheduled ahead
const TICK_MS = 60;
const VOLUME = 0.098; // kept low: background under the sound effects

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
// Drums per 16th step of a bar: kick, snare, hat.
const KICK = [0, 7, 10];
const SNARE = [4, 12];
const HAT = [0, 2, 4, 6, 8, 10, 12, 14];

type Graph = {
  ctx: AudioContext;
  out: GainNode; // music volume / fades
  bus: BiquadFilterNode; // everything goes through the warm low-pass
  echo: GainNode; // send into the delay
  crackle: AudioBufferSourceNode;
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
  timer: number | null; // the scheduler
  stopTimer: number | null; // ends the scheduler after a fade-out
  step: number;
  nextTime: number;
  listeners: Set<() => void>;
  watching: boolean;
  held: boolean; // a game is running: music silent, the disc stays on
  resumeTimer: number | null;
  disarm?: (() => void) | null; // stops waiting to switch on by itself
};
const S: State = ((
  globalThis as typeof globalThis & { __music?: State }
).__music ??= {
  graph: null,
  playing: false,
  away: false,
  timer: null,
  stopTimer: null,
  step: 0,
  nextTime: 0,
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

  const bus = ctx.createBiquadFilter();
  bus.type = "lowpass";
  bus.frequency.value = 3200;
  bus.Q.value = 0.3;
  bus.connect(out);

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

  // Vinyl crackle: looped noise with sparse pops, very quiet.
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] =
      (Math.random() * 2 - 1) * 0.015 +
      (Math.random() < 0.0006 ? (Math.random() * 2 - 1) * 0.6 : 0);
  }
  const crackle = ctx.createBufferSource();
  crackle.buffer = buf;
  crackle.loop = true;
  const hiss = ctx.createBiquadFilter();
  hiss.type = "highpass";
  hiss.frequency.value = 1200;
  const crackleGain = ctx.createGain();
  crackleGain.gain.value = 0.5;
  crackle.connect(hiss).connect(crackleGain).connect(out);
  crackle.start();

  return { ctx, out, bus, echo, crackle };
}

// ── instruments ──────────────────────────────────────────────────────────
function keys(g: Graph, midi: number, t: number, dur: number, vel: number) {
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

function bass(g: Graph, midi: number, t: number, dur: number) {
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

function bell(g: Graph, midi: number, t: number) {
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

function kick(g: Graph, t: number) {
  const { ctx } = g;
  const osc = ctx.createOscillator();
  osc.frequency.setValueAtTime(110, t);
  osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(0.5, t + 0.005);
  env.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
  osc.connect(env).connect(g.bus);
  osc.start(t);
  osc.stop(t + 0.32);
}

let noiseBuf: AudioBuffer | null = null;
function noise(
  g: Graph,
  t: number,
  dur: number,
  gain: number,
  type: BiquadFilterType,
  freq: number,
) {
  const { ctx } = g;
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  const env = ctx.createGain();
  env.gain.setValueAtTime(gain, t);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(env).connect(g.bus);
  src.start(t);
  src.stop(t + dur + 0.02);
}

// ── sequencer ────────────────────────────────────────────────────────────
function scheduleStep(g: Graph, s: number, t: number) {
  const bar = Math.floor(s / STEPS_PER_BAR) % BARS;
  const i = s % STEPS_PER_BAR;
  const chord = CHORDS[bar];

  if (i === 0) chord.notes.forEach((n) => keys(g, n, t, STEP * 14, 0.06));
  if (i === 10)
    chord.notes.slice(1).forEach((n) => keys(g, n + 12, t, STEP * 5, 0.025)); // soft stab
  if (i === 0 || i === 8) bass(g, chord.root, t, STEP * 7);
  if (i === 14) bass(g, chord.root + 7, t, STEP * 2);

  if (KICK.includes(i)) kick(g, t);
  if (SNARE.includes(i)) noise(g, t, 0.18, 0.12, "bandpass", 1800);
  if (HAT.includes(i))
    noise(g, t, 0.04, i % 4 === 2 ? 0.05 : 0.03, "highpass", 7000);

  for (const [b, st, n] of MELODY) if (b === bar && st === i) bell(g, n, t);
}

function pump() {
  const g = S.graph;
  if (!g) return;
  while (S.nextTime < g.ctx.currentTime + LOOKAHEAD) {
    const swing = S.step % 2 === 1 ? STEP * SWING : 0;
    scheduleStep(g, S.step, S.nextTime + swing);
    S.nextTime += STEP;
    S.step = (S.step + 1) % (STEPS_PER_BAR * BARS);
  }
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
  if (!S.graph) return;
  // Coming back during a fade-out: keep the loop going, just turn it up.
  if (S.stopTimer !== null) window.clearTimeout(S.stopTimer);
  S.stopTimer = null;
  if (S.timer === null) {
    S.step = 0;
    S.nextTime = S.graph.ctx.currentTime + 0.08;
    pump();
    S.timer = window.setInterval(pump, TICK_MS);
  }
  fadeTo(VOLUME, FADE_IN);
}

function stopSound() {
  if (!S.graph) return;
  // Keep the notes coming while the volume falls, then stop scheduling.
  fadeTo(0, FADE_OUT);
  if (S.stopTimer !== null) window.clearTimeout(S.stopTimer);
  S.stopTimer = window.setTimeout(
    () => {
      S.stopTimer = null;
      if (S.timer !== null) window.clearInterval(S.timer);
      S.timer = null;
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

// Older builds of this file kept their state inside the module and left a
// stop switch here; if one is still around (open since before this version),
// turn it off once.
const legacy = globalThis as typeof globalThis & { __stopMusic?: () => void };
legacy.__stopMusic?.();
delete legacy.__stopMusic;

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
