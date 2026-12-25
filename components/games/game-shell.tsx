"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { holdMusic } from "@/lib/music";
import { GamePad, PAD_H } from "./game-pad";
import { play } from "@/lib/sound";
import { isDesktop } from "@/lib/screen";

// Shared frame for the sidebar mini-game (components/games/home-game.tsx).
// Owns the canvas (DPR-aware, resized with the card), input (Space / ↑ / W
// or tap), the GSAP ticker, the score + best-score HUD and the idle state,
// which shows `idleView`.
//
// A game only supplies rules and drawing through `create`; who plays it
// (the sprite, its hit box and where it stands) is the `hero`.

export type GameStatus = "idle" | "running" | "over";

/** The playable character: a pixel bitmap plus where it stands at rest. */
export type Hero = {
  cols: number;
  rows: number;
  /** Pixel-exact bitmap (cols × rows), or null while still loading. */
  bitmap: () => HTMLCanvasElement | null;
  /** Fair hit box, in sprite cells. */
  hit: { left: number; right: number; top: number; bottom: number };
  /** Row of the feet (bottom of the drawing) and first row of the head. */
  feet: number;
  head: number;
  /** Resting spot in the card: top-left and the size of one cell, CSS px. */
  box: (W: number, H: number) => { x: number; y: number; cell: number };
};

export type GameApi = {
  ctx: CanvasRenderingContext2D;
  hero: Hero;
  status: () => GameStatus;
  start: (same?: boolean) => void;
  setScore: (score: number) => void;
  gameOver: (score: number) => void;
};

export type Game = {
  /** Card size changed (CSS px). */
  resize: (W: number, H: number) => void;
  /** Space / ↑ / tap while running. A tap passes where it landed on the
   *  card (CSS px); a key passes nothing. */
  action: (at?: { x: number; y: number }) => void;
  /** Reset world state; called on every (re)start. */
  reset: () => void;
  /** Optional: start the same game over (the reset button). Defaults to
   *  `reset`; a shell hosting several games picks another on `reset`. */
  replay?: () => void;
  /** Advance by dt seconds and draw. Canvas is cleared and scaled already. */
  frame: (time: number, dt: number) => void;
  /** Optional: advance by dt seconds and say whether the picture changed.
   *  `frame` then only draws, and only when it did (a grid game stands still
   *  most of the time: no need to repaint it 60 times a second). */
  update?: (dt: number) => boolean;
  /** Optional: pointer x over the card (CSS px), for games steered by mouse or drag. */
  pointer?: (x: number) => void;
  /** Optional: held ← / → (A / D) keys, -1, 0 or 1. Only sent while running. */
  steer?: (dir: number) => void;
  /** Optional: any other key, down or up, while running. Return true to
   *  take it (it then does nothing else, and the page doesn't scroll). */
  key?: (code: string, down: boolean) => boolean;
  /** Optional: where the play field starts (CSS px from the card's top);
   *  the score then sits midway between the logo and it. */
  fieldTop?: () => number;
  /** Optional: which game this is, when one shell hosts several (keeps a
   *  best score per game). */
  readonly id?: string;
};

const OVER_MS = 1800; // "Game over" on phones, before the idle screen

/** Where the illustration sits in the card, in CSS px. */
export function illustrationBox(W: number, H: number) {
  const size = (W * 200) / 480;
  return { x: W * 0.2667, y: H * 0.3238, size, p: size / 40 };
}

export function GameShell({
  label,
  storageKey,
  idleHint,
  overHint,
  create,
  hero: makeHero,
  idleView,
}: {
  label: string;
  storageKey: string;
  idleHint: string;
  overHint: string;
  create: (api: GameApi) => Game;
  /** Who plays: the sprite, its hit box and resting spot. */
  hero: () => Hero;
  /** The idle screen. A button in it marked `data-start`
   *  begins a game (click or keyboard). */
  idleView: ReactNode;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scoreRef = useRef<HTMLSpanElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const hudPlaceRef = useRef<() => void>(() => {});
  const actionRef = useRef<(at?: { x: number; y: number }) => void>(() => {});
  const pointerRef = useRef<(x: number) => void>(() => {});
  // Phones and tablets: the buttons under the field (game-pad.tsx).
  const padRef = useRef<(code: string, down: boolean) => void>(() => {});
  // …which are then the only way to play: a touch on the field does nothing
  // mid-game (it still resumes a paused one, or retries a finished one).
  const deafRef = useRef<() => boolean>(() => false);
  // The hint line follows the mouse; these move it (set up in useGSAP).
  const hintRef = useRef<HTMLParagraphElement>(null);
  const hintFollowRef = useRef<(x: number, y: number) => void>(() => {});
  const hintHomeRef = useRef<(instant?: boolean) => void>(() => {});
  const hintRelayoutRef = useRef<() => void>(() => {});
  const restartRef = useRef<() => void>(() => {});
  const [status, setStatus] = useState<GameStatus>("idle");
  // Scrolling the page (e.g. a Work case study) mid-game pauses it.
  const [paused, setPaused] = useState(false);
  // The hint's text (and width) changes with the status: re-centre it.
  useEffect(() => {
    hintRelayoutRef.current();
    hudPlaceRef.current(); // the score row mounts with the game
  }, [status, paused]);
  const [best, setBest] = useState(0);

  useGSAP(
    () => {
      const wrap = wrapRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!wrap || !canvas || !ctx) return;

      const hero = makeHero();

      let state: GameStatus = "idle";
      let idleCleared = false;
      let redraw = true; // something outside the game changed the picture
      let hi = 0;
      // One best score per game (a shell hosting several keys them by id).
      const key = () => (game?.id ? `${storageKey}-${game.id}` : storageKey);
      let W = 0;
      let H = 0;
      let dpr = 1;

      let pausedNow = false;
      const pause = (on: boolean) => {
        if (on === pausedNow) return;
        pausedNow = on;
        setPaused(on);
      };
      let home = 0; // phones: on the way back to the idle screen
      const set = (s: GameStatus) => {
        window.clearTimeout(home);
        state = s;
        redraw = true;
        pause(false);
        setStatus(s);
        holdMusic(s === "running"); // background music off while playing
      };
      const setScore = (n: number) => {
        if (scoreRef.current)
          scoreRef.current.textContent = String(n).padStart(5, "0");
      };

      // eslint-disable-next-line prefer-const -- assigned right below, used by api.start
      let game: Game;
      const api: GameApi = {
        ctx,
        hero,
        status: () => state,
        start: (same = false) => {
          if (same && game.replay) game.replay();
          else game.reset();
          hudPlaceRef.current();
          hi = Number(localStorage.getItem(key()) || 0);
          setBest(hi);
          setScore(0);
          set("running");
        },
        setScore,
        gameOver: (score) => {
          play("over");
          if (score > hi) {
            hi = score;
            localStorage.setItem(key(), String(hi));
            setBest(hi);
          }
          set("over");
          // Phones and tablets: the final score stays a moment, then the
          // card goes back to its idle screen (a tap before that retries).
          if (!isDesktop())
            home = window.setTimeout(() => set("idle"), OVER_MS);
        },
      };
      game = create(api);
      hi = Number(localStorage.getItem(key()) || 0);
      setBest(hi);

      const resize = () => {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = wrap.clientWidth;
        H = wrap.clientHeight;
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        redraw = true; // (sizing a canvas empties it)
        game.resize(W, H);
        hudPlaceRef.current();
        if (!following) hintHome(true);
      };

      pointerRef.current = (x) => game.pointer?.(x);
      deafRef.current = () => state === "running" && !pausedNow && !isDesktop();
      padRef.current = (code, down) => {
        if (state !== "running") return;
        if (pausedNow) {
          if (down) pause(false);
          return;
        }
        if (code !== "Turn") game.key?.(code, down);
        else if (down) game.action();
      };

      // Score row: midway between the logo's bottom edge (16 + 24 in the
      // 480-wide card) and the top of the play field.
      hudPlaceRef.current = () => {
        const hud = hudRef.current;
        const top = game.fieldTop?.();
        if (!hud || top === undefined || !W) return;
        // Phones and tablets have no logo in the card: the score sits in line
        // with the next piece and Quit.
        hud.style.top = isDesktop()
          ? `${(40 * (W / 480) + top) / 2}px`
          : `${14 + 32 / 2}px`;
      };

      // ── hint line ──────────────────────────────────────────
      // Sits just under the mouse, centred on it and kept inside the card;
      // back to the bottom centre when the mouse leaves (and on touch).
      // On game over it stays in the centre of the card instead.
      const hint = hintRef.current;
      const calm = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      const ease = { duration: calm ? 0 : 0.35, ease: "power3.out" };
      const hintX = hint ? gsap.quickTo(hint, "x", ease) : null;
      const hintY = hint ? gsap.quickTo(hint, "y", ease) : null;
      let following = false;
      const unit = () =>
        isDesktop()
          ? Math.min(window.innerWidth / 1920, window.innerHeight / 1080)
          : 1;
      // Phones and tablets: the line stays above the controls.
      const foot = () => (isDesktop() ? 0 : PAD_H);
      const placeHint = (x: number, y: number, instant: boolean) => {
        if (!hint || !hintX || !hintY) return;
        const pad = 8 * unit();
        const cx = Math.max(pad, Math.min(W - hint.offsetWidth - pad, x));
        const cy = Math.max(
          pad,
          Math.min(H - foot() - hint.offsetHeight - pad, y),
        );
        if (instant) gsap.set(hint, { x: cx, y: cy });
        else {
          hintX(cx);
          hintY(cy);
        }
      };
      // Game over: the line sits still in the middle of the card.
      // Otherwise its home is the bottom centre.
      const hintHome = (instant = false) => {
        following = false;
        if (!hint) return;
        const y =
          state === "over"
            ? (H - hint.offsetHeight) / 2
            : H - foot() - 24 * unit() - hint.offsetHeight;
        placeHint((W - hint.offsetWidth) / 2, y, instant);
      };
      hintFollowRef.current = (x, y) => {
        if (!hint || state === "over") return;
        following = true;
        placeHint(x - hint.offsetWidth / 2, y + 22 * unit(), false);
      };
      hintHomeRef.current = hintHome;
      hintRelayoutRef.current = () => {
        if (state === "over") hintHome(true);
        else if (!following) hintHome(true);
      };

      // ← → steering, for games that want it. Only taken from the page
      // while a game is running, so the keys keep working elsewhere.
      const held = { left: false, right: false };
      const sendSteer = () =>
        game.steer?.(Number(held.right) - Number(held.left));
      const onSteer = (e: KeyboardEvent, down: boolean) => {
        if (!game.steer) return;
        const side =
          e.code === "ArrowLeft" || e.code === "KeyA"
            ? "left"
            : e.code === "ArrowRight" || e.code === "KeyD"
              ? "right"
              : null;
        if (!side) return;
        if (down && state !== "running") return;
        if (down) e.preventDefault();
        held[side] = down;
        sendSteer();
      };
      const onKeyUp = (e: KeyboardEvent) => {
        if (pausedNow) return;
        if (state === "running" && game.key?.(e.code, false))
          e.preventDefault();
        onSteer(e, false);
      };
      const onBlur = () => {
        held.left = held.right = false;
        sendSteer();
      };

      // Phones and tablets: a game begins with its card brought to the
      // middle of the page (Start can be pressed with it half scrolled off).
      const centre = () => {
        if (isDesktop()) return;
        let page = wrap.parentElement;
        while (page && !/auto|scroll/.test(getComputedStyle(page).overflowY))
          page = page.parentElement;
        if (!page) return;
        const card = wrap.getBoundingClientRect();
        const view = page.getBoundingClientRect();
        const off = card.top + card.height / 2 - (view.top + view.height / 2);
        if (Math.abs(off) > 1)
          page.scrollBy({ top: off, behavior: calm ? "instant" : "smooth" });
      };

      actionRef.current = (at) => {
        if (pausedNow) return pause(false); // a tap / space resumes
        if (state !== "running") {
          api.start();
          game.action();
          centre();
          return;
        }
        game.action(at);
      };
      // The reset button: the same game from the start, as a fresh run.
      // Quit (phones and tablets): back to the idle screen.
      restartRef.current = () => {
        if (state === "idle") return;
        held.left = held.right = false;
        sendSteer();
        if (!isDesktop()) return set("idle");
        api.start(true);
        game.action();
      };

      const tick = (time: number, deltaMs: number) => {
        if (state === "idle") {
          // The idle view shows instead: clear once, then leave the canvas be.
          if (!idleCleared) {
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
          }
          idleCleared = true;
          return;
        }
        idleCleared = false;
        const dt =
          state === "running" && !pausedNow
            ? Math.min(deltaMs / 1000, 1 / 20)
            : 0;
        const changed = game.update?.(dt) ?? true;
        if (!changed && !redraw) return;
        redraw = false;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        ctx.imageSmoothingEnabled = false;
        game.frame(time, dt);
      };

      const onKey = (e: KeyboardEvent) => {
        const t0 = e.target;
        const typing =
          t0 instanceof Element &&
          t0.closest("input, textarea, [contenteditable]");
        if (pausedNow) {
          // Paused: only Space / ↑ resume; other keys are the page's.
          if (!typing && (e.code === "Space" || e.code === "ArrowUp")) {
            e.preventDefault();
            pause(false);
          }
          return;
        }
        if (!typing && state === "running" && game.key?.(e.code, true)) {
          e.preventDefault();
          return;
        }
        onSteer(e, true);
        if (e.code !== "Space" && e.code !== "ArrowUp" && e.code !== "KeyW")
          return;
        const t = e.target;
        if (
          t instanceof Element &&
          t.closest("input, textarea, [contenteditable]")
        )
          return;
        // The focused reset button keeps its own Space.
        if (t instanceof Element && t.closest("[data-restart]")) return;
        // A focused button or link elsewhere on the page keeps its own Space.
        if (
          t instanceof Element &&
          t.closest("button, a[href]") &&
          !wrap.contains(t)
        )
          return;
        // From the idle screen only Start begins a game (its own Space
        // included). After one, keys retry while the card is pointed at or
        // focused; ↑ / Space keep scrolling the page panel (Work) otherwise.
        if (
          state !== "running" &&
          (state === "idle" || !wrap.matches(":hover")) &&
          !wrap.contains(document.activeElement)
        )
          return;
        e.preventDefault();
        actionRef.current();
      };

      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(wrap);
      window.addEventListener("keydown", onKey);
      window.addEventListener("keyup", onKeyUp);
      window.addEventListener("blur", onBlur);
      // Scrolling anything outside the card mid-game pauses it.
      const onScrollAway = (e: Event) => {
        if (state !== "running" || pausedNow) return;
        if (e.target instanceof Node && wrap.contains(e.target)) return;
        pause(true);
        held.left = held.right = false;
        sendSteer();
      };
      window.addEventListener("wheel", onScrollAway, {
        capture: true,
        passive: true,
      });
      window.addEventListener("touchmove", onScrollAway, {
        capture: true,
        passive: true,
      });
      gsap.ticker.add(tick);
      return () => {
        if (state === "running") holdMusic(false); // left mid-game
        // The page is kept while hidden, its game isn't: come back to the
        // idle screen, not to a finished (or frozen) game's empty card.
        window.clearTimeout(home);
        setStatus("idle");
        setPaused(false);
        gsap.ticker.remove(tick);
        window.removeEventListener("keydown", onKey);
        window.removeEventListener("keyup", onKeyUp);
        window.removeEventListener("blur", onBlur);
        window.removeEventListener("wheel", onScrollAway, { capture: true });
        window.removeEventListener("touchmove", onScrollAway, {
          capture: true,
        });
        ro.disconnect();
      };
    },
    { scope: wrapRef },
  );

  return (
    <div
      ref={wrapRef}
      data-game-status={status}
      className={`absolute inset-0 select-none ${status === "idle" ? "" : "cursor-pointer"} ${
        // While playing, a drag steers the game instead of scrolling the page.
        status === "running" ? "touch-none" : "touch-manipulation"
      }`}
      onPointerMove={(e) => {
        if (deafRef.current()) return;
        const r = e.currentTarget.getBoundingClientRect();
        pointerRef.current(e.clientX - r.left);
        if (e.pointerType === "mouse")
          hintFollowRef.current(e.clientX - r.left, e.clientY - r.top);
      }}
      onPointerLeave={() => hintHomeRef.current()}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("[data-start]"))
          actionRef.current();
      }}
      onPointerDown={(e) => {
        if (deafRef.current()) return;
        pointerRef.current(
          e.clientX - e.currentTarget.getBoundingClientRect().left,
        );
        // Idle: only the Start button begins a game, not the card round it.
        if (status === "idle") return;
        // Let links and buttons inside the card (logo, Start) work normally.
        if ((e.target as HTMLElement).closest("a, button")) return;
        const r = e.currentTarget.getBoundingClientRect();
        actionRef.current({ x: e.clientX - r.left, y: e.clientY - r.top });
      }}
      role="application"
      aria-label={label}
    >
      {status === "idle" && idleView}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 size-full"
      />

      {status !== "idle" && (
        // Top right, across from the blocks' next piece. Desktop: reset, the
        // same game over from the start. Phones and tablets: "Quit", back to
        // the idle screen (level with the score, 44 tall to tap, its end as
        // far in as the next piece: 20 of 480).
        <button
          type="button"
          data-restart
          aria-label={isDesktop() ? "Reset game" : "Quit game"}
          onClick={(e) => {
            e.currentTarget.blur(); // so Space goes back to the game
            restartRef.current();
          }}
          className="group absolute top-[calc(var(--u)*14)] right-[calc(var(--u)*14)] z-10 grid size-[max(28px,calc(var(--u)*32))] max-lg:top-2 max-lg:right-[calc(4.17%-12px)] max-lg:h-11 max-lg:w-auto max-lg:px-3 cursor-pointer place-items-center rounded-full text-ink transition-colors duration-200 outline-none hover:text-accent focus-visible:text-accent focus-visible:outline-2 focus-visible:outline-accent"
        >
          <span className="font-mono text-mono lg:hidden">Quit</span>
          <svg
            viewBox="0 0 16 16"
            aria-hidden
            className="max-lg:hidden size-[max(14px,calc(var(--u)*16))] transition-transform duration-500 ease-out group-hover:-rotate-180"
          >
            <path
              d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9M2.5 2.2v2.9h2.9"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="square"
            />
          </svg>
        </button>
      )}
      {status !== "idle" && (
        <GamePad onKey={(code, down) => padRef.current(code, down)} />
      )}
      {status !== "idle" && (
        <div
          ref={hudRef}
          className="pointer-events-none absolute top-14 left-1/2 flex -translate-1/2 gap-3 font-mono text-mono whitespace-nowrap uppercase"
        >
          {best > 0 && (
            <span className="text-ink-muted">
              HI {String(best).padStart(5, "0")}
            </span>
          )}
          <span ref={scoreRef} className="text-ink">
            00000
          </span>
        </div>
      )}
      <p
        ref={hintRef}
        className="pointer-events-none absolute top-0 left-0 rounded-full bg-[#f0f0f0]/90 px-3 py-1 font-mono text-mono whitespace-nowrap text-[#6b6b6b] uppercase empty:hidden"
      >
        {status === "idle" && idleHint}
        {status === "running" &&
          paused &&
          (window.matchMedia("(pointer: coarse)").matches
            ? "Paused · tap to resume"
            : "Paused · space to resume")}
        {/* Only shown after a run, so reading the pointer here can't
            mismatch the server render. Touch screens: "tap", not "space". */}
        {status === "over" &&
          (window.matchMedia("(pointer: coarse)").matches
            ? overHint.replace("space", "tap")
            : overHint)}
      </p>
    </div>
  );
}
