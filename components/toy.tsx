"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { FromWorker, SceneName, ToWorker } from "@/lib/toy/messages";

// Hiếu as a 3D clay figure (lib/toy), busy with something else on each page.
// One canvas for the whole visit: whoever shows it takes it in, and he goes
// on from what he was doing. It's drawn in a worker, off the page's thread.

type Toy = {
  canvas: HTMLCanvasElement;
  send: (m: ToWorker, transfer?: Transferable[]) => void;
  state: "waiting" | FromWorker;
  onState: (() => void) | null;
  begun: boolean;
};
let toy: Toy | null = null;

function theToy(): Toy {
  if (toy) return toy;
  const canvas = document.createElement("canvas");
  canvas.className = "absolute inset-0 size-full";
  const t: Toy = {
    canvas,
    send: () => {},
    state: "waiting",
    onState: null,
    begun: false,
  };
  toy = t;
  const now = (s: FromWorker) => {
    t.state = s;
    t.onState?.();
  };
  // Older browsers can't draw in a worker: they keep the pixel mascot.
  if (!("transferControlToOffscreen" in canvas)) {
    t.state = "fail";
    return t;
  }
  const worker = new Worker(
    new URL("../lib/toy/toy.worker.ts", import.meta.url),
    {
      type: "module",
    },
  );
  worker.onmessage = (e: MessageEvent<FromWorker>) => now(e.data);
  worker.onerror = () => now("fail");
  t.send = (m, transfer = []) => worker.postMessage(m, transfer);
  return t;
}

const sharp = () => Math.min(window.devicePixelRatio || 1, 2);

export function Toy({
  scene,
  className,
  fallback,
}: {
  scene: SceneName;
  className?: string;
  /** Shown instead where there's no WebGL. */
  fallback: React.ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<Toy["state"]>("waiting");
  const sceneRef = useRef(scene);

  useEffect(() => {
    sceneRef.current = scene;
    if (toy?.begun) toy.send({ do: "scene", scene });
  }, [scene]);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const t = theToy();
    el.append(t.canvas);
    t.onState = () => setState(t.state);
    t.onState();
    if (t.state === "fail") return;
    const size = () => ({
      w: el.clientWidth,
      h: el.clientHeight,
      dpr: sharp(),
    });
    const ro = new ResizeObserver(() => {
      const s = size();
      if (!s.w || !s.h) return;
      if (t.begun) return t.send({ do: "size", ...s });
      t.begun = true;
      const canvas = t.canvas.transferControlToOffscreen();
      t.send(
        {
          do: "init",
          canvas,
          ...s,
          scene: sceneRef.current,
          still: matchMedia("(prefers-reduced-motion: reduce)").matches,
        },
        [canvas],
      );
    });
    ro.observe(el);
    if (t.begun) t.send({ do: "run", on: true });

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
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      t.onState = null;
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
