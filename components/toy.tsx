"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { isPlaying, onMusicChange } from "@/lib/music";
import { isDesktop } from "@/lib/screen";
import {
  type FromWorker,
  HERO,
  type SceneName,
  type ToWorker,
} from "@/lib/toy/messages";

// Hiếu as a 3D clay figure (lib/toy), busy with something else on each page.
// One canvas for the whole visit: whoever shows it takes it in, and he goes
// on from what he was doing. It's drawn in a worker, off the page's thread.

type Toy = {
  phone: boolean; // a phone's or tablet's, else the sidebar's
  canvas: HTMLCanvasElement;
  send: (m: ToWorker, transfer?: Transferable[]) => void;
  state: "waiting" | "ready" | "fail";
  hero: ImageBitmap[] | null;
  onState: (() => void) | null;
  fail: () => void;
  begun: boolean;
  size: string; // the last one sent
  onWay: ((m: { walk: number } | "sat" | "ready" | "fail") => void) | null;
  end: () => void;
};
let toy: Toy | null = null;

function theToy(phone: boolean): Toy {
  // (the screen turned from the one into the other: each has its own)
  if (toy && toy.phone !== phone) toy.end();
  if (toy) return toy;
  const canvas = document.createElement("canvas");
  canvas.className = "absolute inset-0 size-full";
  const t: Toy = {
    phone,
    canvas,
    send: () => {},
    state: "waiting",
    hero: null,
    onState: null,
    fail: () => now("fail"),
    begun: false,
    size: "",
    onWay: null,
    end: () => {
      worker?.terminate();
      clearTimeout(patience);
      canvas.remove();
      if (toy === t) toy = null;
    },
  };
  let patience = 0;
  toy = t;
  let worker: Worker | undefined;
  const now = (s: "ready" | "fail") => {
    if (t.state === "fail") return; // (for good)
    if (s === "fail") {
      worker?.terminate();
      t.send = () => {};
    }
    t.state = s;
    t.onState?.();
  };
  // Older browsers can't draw in a worker: they keep the pixel mascot.
  if (!("transferControlToOffscreen" in canvas)) {
    t.state = "fail";
    return t;
  }
  try {
    worker = new Worker(new URL("../lib/toy/toy.worker.ts", import.meta.url), {
      type: "module",
    });
  } catch {
    t.state = "fail";
    return t;
  }
  worker.onmessage = (e: MessageEvent<FromWorker>) => {
    const m = e.data;
    if (m === "sat" || (typeof m === "object" && "walk" in m))
      return t.onWay?.(m);
    if (typeof m === "string") return now(m);
    t.hero?.forEach((b) => b.close());
    t.hero = m.hero;
  };
  worker.onerror = () => now("fail");
  t.send = (m, transfer = []) => {
    try {
      worker?.postMessage(m, transfer);
    } catch {
      now("fail");
    }
  };
  // Never heard back: no empty card.
  const wait = () => {
    patience = window.setTimeout(() => {
      if (document.hidden) wait();
      else if (t.state === "waiting") now("fail");
    }, 10000);
  };
  wait();
  return t;
}

/** Him in the brick breaker: standing (`side` 0) or running, `step` steps
 *  into it. Null where there isn't one yet; "none" where there's no 3D. */
export function heroPicture(side: number, step: number) {
  if (toy?.state === "fail") return "none";
  const all = toy?.hero;
  if (!all) return null;
  if (!all.length) return "none";
  const { steps } = HERO;
  return all[
    side ? 1 + (side < 0 ? steps : 0) + (Math.floor(step) % steps) : 0
  ];
}

const sharp = () => Math.min(window.devicePixelRatio || 1, 2);

export function Toy({
  scene,
  className,
  fallback,
  onWay,
  walk = true,
  idle = false,
}: {
  scene: SceneName;
  className?: string;
  /** Shown instead where there's no WebGL. */
  fallback: React.ReactNode;
  /** On a phone or tablet (mobile-buddy.tsx): told how he's doing. Taken off
   *  the page he's gone, worker and all. */
  onWay?: Toy["onWay"];
  /** Whether he starts by walking in to his desk (on Work). */
  walk?: boolean;
  /** Out of sight: he isn't drawn. */
  idle?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<Toy["state"]>(
    // (back from a game: he's there already, no fading in)
    () => toy?.state ?? "waiting",
  );
  const sceneRef = useRef(scene);
  const wayRef = useRef(onWay);
  const walkRef = useRef(walk);
  const idleRef = useRef(idle);
  // His headphones: on his ears while the record player plays, else round his
  // neck.
  const quiet = !useSyncExternalStore(onMusicChange, isPlaying, () => false);
  const quietRef = useRef(quiet);

  useEffect(() => {
    sceneRef.current = scene;
    if (toy?.begun) toy.send({ do: "scene", scene });
  }, [scene]);
  useEffect(() => {
    quietRef.current = quiet;
    if (toy?.begun) toy.send({ do: "quiet", quiet });
  }, [quiet]);
  useEffect(() => {
    idleRef.current = idle;
    if (toy?.begun) toy.send({ do: "run", on: !document.hidden && !idle });
  }, [idle]);

  useLayoutEffect(() => {
    const el = box.current;
    // (known already that there's no 3D here)
    if (!el) return wayRef.current?.("fail");
    const phone = !!wayRef.current;
    // (the sidebar's, for a moment there on a phone too: the server sends it)
    if (!phone && !isDesktop()) return;
    const t = theToy(phone);
    el.append(t.canvas);
    t.onWay = (m) => wayRef.current?.(m);
    t.onState = () => {
      setState(t.state);
      if (t.state !== "waiting") t.onWay?.(t.state);
    };
    t.onState();
    if (t.state === "fail") return;
    const size = () => ({
      w: el.clientWidth,
      h: el.clientHeight,
      dpr: sharp(),
    });
    // (Safari goes on drawing in a tab nobody sees)
    const onSeen = () =>
      t.send({ do: "run", on: !document.hidden && !idleRef.current });
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const fit = () => {
      const s = size();
      const key = `${s.w} ${s.h} ${s.dpr}`;
      if (!s.w || !s.h || key === t.size) return;
      t.size = key;
      if (t.begun) return t.send({ do: "size", ...s });
      t.begun = true;
      let canvas: OffscreenCanvas;
      try {
        canvas = t.canvas.transferControlToOffscreen();
      } catch {
        return t.fail();
      }
      t.send(
        {
          do: "init",
          canvas,
          ...s,
          scene: sceneRef.current,
          still: calm.matches,
          walk: walkRef.current,
          quiet: quietRef.current,
          phone,
        },
        [canvas],
      );
      if (idleRef.current) onSeen();
    };
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    // (a move to a screen of another sharpness, or the setting changed)
    let screen: MediaQueryList;
    const onScreen = () => {
      screen?.removeEventListener("change", onScreen);
      screen = matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
      screen.addEventListener("change", onScreen);
      fit();
    };
    onScreen();
    window.addEventListener("resize", fit);
    const onCalm = () => t.send({ do: "still", still: calm.matches });
    calm.addEventListener("change", onCalm);
    document.addEventListener("visibilitychange", onSeen);
    if (t.begun) onSeen();

    // His head and eyes go after the mouse, once a frame at most.
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      if (frame || e.pointerType !== "mouse") return;
      const { clientX, clientY } = e;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const r = el.getBoundingClientRect();
        const far = (d: number, reach: number) =>
          Math.max(-1, Math.min(1, d / reach));
        t.send({
          do: "look",
          x: far(clientX - (r.x + r.width / 2), r.width * 1.2),
          y: far(clientY - (r.y + r.height * 0.35), r.height * 0.8),
        });
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      ro.disconnect();
      screen.removeEventListener("change", onScreen);
      calm.removeEventListener("change", onCalm);
      document.removeEventListener("visibilitychange", onSeen);
      window.removeEventListener("resize", fit);
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      t.onState = t.onWay = null;
      if (phone) return t.end();
      // Off the page (a game is on): nothing to draw.
      if (t.begun) t.send({ do: "run", on: false });
    };
  }, []);

  if (state === "fail") return fallback;
  return (
    <div
      ref={box}
      aria-hidden
      className={`pointer-events-none transition-opacity duration-500 ${state === "ready" ? "" : "opacity-0"} ${className ?? ""}`}
    />
  );
}
