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
  | { do: "run"; on: boolean };

/** Back from it: the first picture is up, or there's no WebGL here. */
export type FromWorker = "ready" | "fail";
