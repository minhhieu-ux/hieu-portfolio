import { ARRIVED, leadIn } from "./arrive";
import type { FromWorker, ToWorker } from "./messages";
import { createStage, halfOf, type Stage } from "./stage";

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
let first = ""; // the scene he came up in
let moved = false; // …and whether another was asked for since
let shot = false;
let phone = false;
const shoot = (after = 300) => {
  clearTimeout(shooting);
  shooting = setTimeout(async () => {
    if (!stage || stage.lost() || (on && stage.busy())) return shoot();
    shot = true;
    try {
      const hero = await stage.portraits(tall);
      say({ hero }, hero);
    } catch {
      say({ hero: [] }); // (no pictures: the pixel one plays)
    }
  }, after) as unknown as number;
};
const loop = (time: number) => {
  frame = requestAnimationFrame(loop);
  // 60 pictures a second on any screen, 30 while he only sits or stands there.
  if (time - last < 1000 / (stage?.calm() ? 30 : 60) - 6) return;
  const dt = Math.min((time - last) / 1000, 0.05);
  last = time;
  stage?.draw(dt);
};
// (a phone's: once he's out of sight)
let preparing = false;
const prepare = async () => {
  if (preparing) return;
  preparing = true;
  const more = await stage?.warm(["work", "about", "gallery"]);
  setTimeout(() => {
    preparing = false;
    if (more && !on) prepare();
  }, 250);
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
      // First on the Work page: he walks in while its covers load.
      first = data.scene;
      phone = data.phone;
      const arrive =
        !still && data.walk && first === "work"
          ? leadIn(halfOf(data.w / data.h))
          : null;
      let walks = false;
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
        stage = createStage(data.canvas, data.scene, arrive, data.quiet, () =>
          say("fail"),
        );
        stage.resize(data.w, data.h, data.dpr);
        tall = Math.round(data.h * data.dpr * 0.24);
        await stage.ready();
        // (opened on a case study: no walking in)
        walks = arrive !== null && !still && !moved;
        if (walks) stage.draw(0);
        else stage.settle();
      } catch {
        return say("fail");
      }
      ready = true;
      say("ready");
      const way = ARRIVED + (arrive ?? 0);
      if (walks) say({ walk: way });
      go();
      if (phone) {
        // (hidden meanwhile: he still says so once he's back and sits)
        if (!on) prepare();
        const sat = () => (stage?.busy() ? setTimeout(sat, 60) : say("sat"));
        return void sat();
      }
      // (what takes a moment waits till he sits: no hitch on his way)
      const later = walks ? way * 1000 + 300 : 0;
      shoot(on ? later + 300 : 0);
      const warm = async () => {
        if (on && stage?.busy()) setTimeout(warm, 300);
        else if (await stage?.warm()) setTimeout(warm, 250);
      };
      setTimeout(warm, later + 800);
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
      moved ||= data.scene !== first;
      stage?.show(data.scene);
      if (still) go();
      return;
    case "quiet":
      stage?.quiet(data.quiet, still || !on);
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
      // (a game already: he may be needed in it)
      if (!on && ready && phone) prepare();
      else if (!on && ready && !shot) shoot(0);
      return go();
  }
};
