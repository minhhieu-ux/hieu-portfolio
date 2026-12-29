import type { SceneName } from "./scenes";

export type { SceneName };

/** To the worker that plays the toy (toy.worker.ts). Sizes in CSS px. */
export type ToWorker =
  | {
      do: "init";
      canvas: OffscreenCanvas;
      w: number;
      h: number;
      dpr: number;
      scene: SceneName;
      /** Reduced motion: one still picture per scene. */
      still: boolean;
    }
  | { do: "size"; w: number; h: number; dpr: number }
  | { do: "scene"; scene: SceneName }
  | { do: "look"; x: number; y: number }
  | { do: "run"; on: boolean }
  | { do: "still"; still: boolean };

/** Back from it: the first picture is up, there's no WebGL here, or he's
 *  been photographed for the brick breaker (HERO). */
export type FromWorker = "ready" | "fail" | { hero: ImageBitmap[] };

/** The pictures of him the brick breaker plays with, empty-handed: standing,
 *  then `steps` of a run to the right, then as many to the left. */
export const HERO = { steps: 8, shape: 0.8 /* width / height */ };
