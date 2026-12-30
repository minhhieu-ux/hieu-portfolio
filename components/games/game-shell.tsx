"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { holdMusic } from "@/lib/music";
import { play } from "@/lib/sound";
import { Continue, type ContinueApi } from "./continue";

// Shared frame for the sidebar mini-game (components/games/home-game.tsx).
// Owns the canvas (DPR-aware, resized with the card), input (Space / ↑ / W
// or tap), the GSAP ticker, the score + best-score HUD and the idle state,
// which shows `idleView`; and, once a game is lost, whether to
// go on (continue.tsx).
//
// A game only supplies rules and drawing through `create`; who plays it
// (his pictures) is the `hero`.

export type GameStatus = "idle" | "running" | "over";

/** The playable character, empty-handed. */
export type Hero = {
  /** Width / height. */
  shape: number;
  /** Him standing (`side` 0) or running left / right (-1 / 1), `step` steps
   *  into it. Null while there's none yet. */
  picture: (
    side: number,
    step: number,
  ) => ImageBitmap | HTMLCanvasElement | null;
};

export type GameApi = {
  ctx: CanvasRenderingContext2D;
  hero: Hero;
  status: () => GameStatus;
  start: () => void;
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

/** Where the illustration sits in the card, in CSS px. */
export function illustrationBox(W: number, H: number) {
  const size = (W * 200) / 480;
  return { x: W * 0.2667, y: H * 0.3238, size, p: size / 40 };
}

export function GameShell({
  label,
  storageKey,
  idleHint,
  create,
  hero,
  idleView,
  page,
}: {
  label: string;
  /** Where the card is: somewhere else, and it's back to the idle screen. */
  page: string;
  storageKey: string;
  idleHint: string;
  create: (api: GameApi) => Game;
  /** Who plays. */
  hero: Hero;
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
  // The hint line follows the mouse; these move it (set up in useGSAP).
  const hintRef = useRef<HTMLParagraphElement>(null);
  const hintFollowRef = useRef<(x: number, y: number) => void>(() => {});
  const hintHomeRef = useRef<(instant?: boolean) => void>(() => {});
  const hintRelayoutRef = useRef<() => void>(() => {});
  const quitRef = useRef<() => void>(() => {});
  const continueRef = useRef<ContinueApi>(null);
  const [status, setStatus] = useState<GameStatus>("idle");
  // Scrolling the page (e.g. a Work case study) mid-game pauses it.
  const [paused, setPaused] = useState(false);
  // The hint's text (and width) changes with the status: re-centre it.
  useEffect(() => {
    hintRelayoutRef.current();
    hudPlaceRef.current(); // the score row mounts with the game
  }, [status, paused]);
  const [best, setBest] = useState(0);
  useEffect(() => quitRef.current(), [page]);

  useGSAP(
    () => {
      const wrap = wrapRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!wrap || !canvas || !ctx) return;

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
      const set = (s: GameStatus) => {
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
        start: () => {
          game.reset();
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
      // Score row: midway between the logo's bottom edge (16 + 24 in the
      // 480-wide card) and the top of the play field.
      hudPlaceRef.current = () => {
        const hud = hudRef.current;
        const top = game.fieldTop?.();
        if (!hud || top === undefined || !W) return;
        hud.style.top = `${(40 * (W / 480) + top) / 2}px`;
      };

      // ── hint line ──────────────────────────────────────────
      // Sits just under the mouse, centred on it and kept inside the card;
      // back to the bottom centre when the mouse leaves (and on touch).
      const hint = hintRef.current;
      const calm = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      const ease = { duration: calm ? 0 : 0.35, ease: "power3.out" };
      const hintX = hint ? gsap.quickTo(hint, "x", ease) : null;
      const hintY = hint ? gsap.quickTo(hint, "y", ease) : null;
      let following = false;
      const unit = () =>
        Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
      const placeHint = (x: number, y: number, instant: boolean) => {
        if (!hint || !hintX || !hintY) return;
        const pad = 8 * unit();
        const cx = Math.max(pad, Math.min(W - hint.offsetWidth - pad, x));
        const cy = Math.max(pad, Math.min(H - hint.offsetHeight - pad, y));
        if (instant) gsap.set(hint, { x: cx, y: cy });
        else {
          hintX(cx);
          hintY(cy);
        }
      };
      // Its home is the bottom centre.
      const hintHome = (instant = false) => {
        following = false;
        if (!hint) return;
        placeHint(
          (W - hint.offsetWidth) / 2,
          H - 24 * unit() - hint.offsetHeight,
          instant,
        );
      };
      hintFollowRef.current = (x, y) => {
        if (!hint) return;
        following = true;
        placeHint(x - hint.offsetWidth / 2, y + 22 * unit(), false);
      };
      hintHomeRef.current = hintHome;
      hintRelayoutRef.current = () => {
        if (!following) hintHome(true);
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
      // The keys the game has taken and that are still down: it always hears
      // of their release, paused or not.
      const down = new Set<string>();
      const onKeyUp = (e: KeyboardEvent) => {
        if (down.delete(e.code) && state === "running") {
          game.key?.(e.code, false);
          e.preventDefault();
        }
        onSteer(e, false);
      };
      const onBlur = () => {
        if (state === "running") down.forEach((c) => game.key?.(c, false));
        down.clear();
        held.left = held.right = false;
        sendSteer();
      };

      actionRef.current = (at) => {
        if (pausedNow) return pause(false); // a tap / space resumes
        if (state !== "running") {
          api.start();
          game.action();
          return;
        }
        game.action(at);
      };
      // Quit: back to the idle screen.
      quitRef.current = () => {
        if (state === "idle") return;
        held.left = held.right = false;
        sendSteer();
        set("idle");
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
        // The browser's own shortcuts
        if (e.metaKey || e.ctrlKey || e.altKey) return;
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
        // The focused Quit button, or one elsewhere on the page, keeps its
        // own Space.
        const own =
          e.code === "Space" &&
          t0 instanceof Element &&
          (t0.closest("[data-quit]") ||
            (t0.closest("button, a[href]") && !wrap.contains(t0)));
        if (own) return;
        if (!typing && state === "running" && game.key?.(e.code, true)) {
          down.add(e.code);
          e.preventDefault();
          return;
        }
        // Lost: ← → (or ↑ ↓) move the arrow, Space or Enter takes what it's at (while the
        // card is pointed at or focused; else they're the page's).
        if (state === "over") {
          const yes = ["ArrowLeft", "KeyA", "ArrowUp", "KeyW"].includes(e.code);
          const no = ["ArrowRight", "KeyD", "ArrowDown", "KeyS"].includes(
            e.code,
          );
          const take = e.code === "Space" || e.code === "Enter";
          if (typing || !(yes || no || take)) return;
          if (!wrap.matches(":hover") && !wrap.contains(document.activeElement))
            return;
          e.preventDefault();
          if (e.repeat) return; // (still held from the game)
          if (take) continueRef.current?.take();
          else continueRef.current?.point(yes);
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
        // The focused Quit button keeps its own Space.
        if (t instanceof Element && t.closest("[data-quit]")) return;
        // A focused button or link elsewhere on the page keeps its own Space.
        if (
          t instanceof Element &&
          t.closest("button, a[href]") &&
          !wrap.contains(t)
        )
          return;
        // From the idle screen only Start begins a game (its own Space
        // included).
        if (state !== "running" && !wrap.contains(document.activeElement))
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
      className={`absolute inset-0 select-none ${status === "running" ? "cursor-pointer" : ""} ${
        // While playing, a drag steers the game instead of scrolling the page.
        status === "running" ? "touch-none" : "touch-manipulation"
      }`}
      onPointerMove={(e) => {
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
        pointerRef.current(
          e.clientX - e.currentTarget.getBoundingClientRect().left,
        );
        // Only the button begins a game (again), not the card round it.
        if (status !== "running") return;
        // Let links and buttons inside the card (logo, Quit) work normally.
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
        className={`pointer-events-none absolute inset-0 size-full transition-opacity duration-300 ${status === "over" ? "opacity-15" : ""}`}
      />
      {status === "over" && (
        <Continue
          ref={continueRef}
          onYes={() => actionRef.current()}
          onNo={() => quitRef.current()}
        />
      )}

      {status === "running" && (
        // Only while playing (lost, NO is the way out). Top right, across from the blocks' next piece (its end as far in:
        // 20 of 480). Quit: back to the idle screen.
        <button
          type="button"
          data-quit
          aria-label="Quit game"
          onClick={() => quitRef.current()}
          className="absolute top-[calc(var(--u)*14)] right-[calc(4.17%-var(--u)*12)] z-10 flex h-[max(28px,calc(var(--u)*32))] cursor-pointer items-center rounded-full px-[calc(var(--u)*12)] font-mono text-mono text-ink transition-colors duration-200 outline-none hover:text-accent focus-visible:text-accent focus-visible:outline-2 focus-visible:outline-accent"
        >
          Quit
        </button>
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
      </p>
    </div>
  );
}
