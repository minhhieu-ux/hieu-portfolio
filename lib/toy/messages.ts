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
      /** First on Work: he walks in to his desk. */
      walk: boolean;
      /** The sound is off: his headphones are round his neck. */
      quiet: boolean;
      /** On a phone or tablet (components/mobile-buddy.tsx): no game, no case
       *  study. The other pages' scenes are made while he's out of sight. */
      phone: boolean;
    }
  | { do: "size"; w: number; h: number; dpr: number }
  | { do: "scene"; scene: SceneName }
  | { do: "quiet"; quiet: boolean }
  | { do: "look"; x: number; y: number }
  | { do: "run"; on: boolean }
  | { do: "still"; still: boolean };

/** Back from it: the first picture is up, there's no WebGL here, he sets out
 *  (`walk`: for so many s) and is at his desk, or he's been photographed for
 *  the brick breaker (HERO). */
export type FromWorker =
  "ready" | "fail" | "sat" | { walk: number } | { hero: ImageBitmap[] };

/** The pictures of him the brick breaker plays with, empty-handed: standing,
 *  then `steps` of a run to the right, then as many to the left. */
export const HERO = { steps: 8, shape: 0.8 /* width / height */ };
