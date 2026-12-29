import type { FromWorker, ToWorker } from "./messages";
import { createStage, type Stage } from "./stage";

// The toy is modelled and drawn here, off the page's own thread: scrolling,
// hovers and the way between pages never wait for it.

let stage: Stage | null = null;
let still = false;
let on = true;
let ready = false;
let frame = 0;
let last = 0;

const say = (m: FromWorker) => self.postMessage(m);
const loop = (time: number) => {
  frame = requestAnimationFrame(loop);
  const dt = Math.min((time - last) / 1000, 0.05);
  last = time;
  stage?.draw(dt);
};
const go = () => {
  cancelAnimationFrame(frame);
  if (!stage || !ready || !on) return;
  if (still) return stage.settle();
  last = performance.now();
  frame = requestAnimationFrame(loop);
};

self.onmessage = async ({ data }: MessageEvent<ToWorker>) => {
  switch (data.do) {
    case "init": {
      still = data.still;
      try {
        stage = createStage(data.canvas, data.scene);
        stage.resize(data.w, data.h, data.dpr);
        await stage.ready();
        stage.settle();
      } catch {
        return say("fail");
      }
      ready = true;
      say("ready");
      return go();
    }
    case "size":
      stage?.resize(data.w, data.h, data.dpr);
      // (sizing a canvas empties it)
      if (ready) stage?.draw(0);
      return;
    case "scene":
      stage?.show(data.scene);
      if (still) go();
      return;
    case "look":
      return stage?.look(data.x, data.y);
    case "run":
      if (on === data.on) return;
      on = data.on;
      return go();
  }
};
