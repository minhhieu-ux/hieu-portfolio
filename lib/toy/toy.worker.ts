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

const say = (m: FromWorker, transfer: Transferable[] = []) =>
  self.postMessage(m, { transfer });
// For the brick breaker: once he's up, and again when his size changes.
let tall = 0;
let shooting = 0;
const shoot = () => {
  clearTimeout(shooting);
  shooting = setTimeout(async () => {
    const hero = await stage?.portraits(tall);
    if (hero) say({ hero }, hero);
  }, 300) as unknown as number;
};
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
      // (the browser may take WebGL away, and mostly gives it back)
      let lost = 0;
      data.canvas.addEventListener("webglcontextlost", () => {
        lost = setTimeout(() => say("fail"), 3000) as unknown as number;
      });
      data.canvas.addEventListener("webglcontextrestored", () => {
        clearTimeout(lost);
        stage?.draw(0);
        shoot();
      });
      try {
        stage = createStage(data.canvas, data.scene);
        stage.resize(data.w, data.h, data.dpr);
        tall = Math.round(data.h * data.dpr * 0.24);
        await stage.ready();
        stage.settle();
      } catch {
        return say("fail");
      }
      ready = true;
      say("ready");
      go();
      shoot();
      const warm = () => {
        if (stage?.warm()) setTimeout(warm, 250);
      };
      setTimeout(warm, 800);
      return;
    }
    case "size":
      stage?.resize(data.w, data.h, data.dpr);
      // (sizing a canvas empties it)
      tall = Math.round(data.h * data.dpr * 0.24);
      if (ready) {
        stage?.draw(0);
        shoot();
      }
      return;
    case "scene":
      stage?.show(data.scene);
      if (still) go();
      return;
    case "look":
      return stage?.look(data.x, data.y);
    case "still":
      still = data.still;
      return go();
    case "run":
      if (on === data.on) return;
      on = data.on;
      return go();
  }
};
