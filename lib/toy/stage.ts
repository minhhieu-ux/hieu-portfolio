import {
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShadowMaterial,
  WebGLRenderer,
} from "three";
import { between, createHieu, mix, type Pose } from "./hieu";
import { HERO } from "./messages";
import { createScenes, REST, type SceneName, type ToyScene } from "./scenes";

export type { SceneName };

// The set he plays on: one canvas, one WebGL context for the whole visit. He
// goes from one page's scene to the next in place.

const WAIT = 0.08; // s before the first prop
const MOVE = 0.75; // s from one scene's pose to the next
const POP = 0.5; // s for a prop to pop in
const OFF = 1.15; // s to take the headphones down round his neck, or put them on
const STEP = 0.045; // …each this much after the one before

/** How much the picture shows of the set, for its shape: units up. */
const tallOf = (aspect: number) => Math.max(4.7, 3.7 / aspect);
/** …and to either side of the middle. */
export const halfOf = (aspect: number) => (tallOf(aspect) * aspect) / 2;

const inOut = (k: number) =>
  k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
const back = (k: number) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));

export function createStage(
  canvas: OffscreenCanvas,
  first: SceneName,
  arrive: number | null,
  bare: boolean,
  broken: () => void,
) {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
    // (no graphics card to draw with: the pixel mascot is kinder)
    failIfMajorPerformanceCaveat: true,
  });
  renderer.debug.onShaderError = broken;
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // every other frame is plenty
  let odd = false;
  const world = new Scene();
  // Warm key from the top left, as the page's own shadows have it.
  const key = new DirectionalLight("#fff6ec", 1.6);
  key.position.set(-1.1, 6.6, 1.9);
  key.castShadow = true;
  key.shadow.mapSize.set(512, 512);
  Object.assign(key.shadow.camera, {
    left: -2,
    right: 2,
    top: 2.4,
    bottom: -1.8,
    near: 1,
    far: 12,
  });
  key.shadow.radius = 7;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  const floor = new Mesh(
    new PlaneGeometry(12, 12),
    new ShadowMaterial({ opacity: 0.07 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  world.add(key, new HemisphereLight("#ffffff", "#e8e1da", 2.7), floor);

  const camera = new PerspectiveCamera(20, 1, 1, 30);
  const set = new Group();
  world.add(set);
  const hieu = createHieu();
  set.add(hieu.root);

  // The headphones off his ears: 0 … 1, the hand's way there and back included.
  const music = { off: bare ? 1 : 0 };
  let quiet = bare;
  const make = createScenes(arrive, music);
  const made: Partial<Record<SceneName, ToyScene>> = {};
  const sceneOf = (n: SceneName) => {
    const s = (made[n] ??= make[n]());
    if (!s.props.parent) {
      set.add(s.props);
      s.props.visible = false;
    }
    return s;
  };

  let name = first;
  let now = sceneOf(first);
  now.props.visible = true;
  let was: ToyScene | null = null;
  let from: Pose | null = null;
  let left: number[] = []; // how far out the last scene's props were
  let pose: Pose = now.frame(0);
  let turn0 = now.turn;
  let at0 = now.at;
  let look0 = now.look;
  let began = 0; // when this scene came on: each starts at its beginning
  let since = 0; // s into the change
  let worn = now.phones ? 1 : 0; // the headphones: on, off or between
  let t = 0;
  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  let blinkAt = 2.5;

  /** Where the headphones belong: 1 round his neck, 0 on his ears. */
  const bareNow = () => (quiet && now.phones !== "always" ? 1 : 0);

  const popped = (g: Group, k: (i: number) => number) => {
    g.children.forEach((c, i) => {
      const base = (c.userData.base ??= c.scale.clone());
      const v = k(i);
      c.visible = v > 0.002;
      c.userData.pop = v;
      if (c.userData.last !== v) c.scale.copy(base).multiplyScalar(v || 1e-3);
      c.userData.last = v;
    });
  };

  const gone = (s: ToyScene) => {
    s.props.visible = false;
    s.arrived?.(); // (left before he sat down: next time he's there)
  };

  const draw = (dt: number) => {
    t += dt;
    since += dt;
    const k = from ? inOut(clamp(since / MOVE)) : 1;
    // (none on him yet: they come on where they belong)
    if (worn < 0.05) music.off = bareNow();
    // (walking in, he leaves them as they are: his hands are busy)
    else if (!now.arriving?.())
      music.off = clamp(music.off + ((bareNow() ? 1 : -1) * dt) / OFF);
    const target = now.frame(t - began);
    pose = from ? between(from, target, k) : target;
    if (from) {
      popped(now.props, (i) => back(clamp((since - WAIT - i * STEP) / POP)));
      if (was) {
        // (from however far out they were)
        popped(
          was.props,
          (i) => (left[i] ?? 1) * (1 - clamp(since / 0.24) ** 2),
        );
        if (since > 0.24) gone(was);
      }
      if (since > MOVE + POP + now.props.children.length * STEP) {
        from = was = null;
        popped(now.props, () => 1);
      }
    }
    worn += ((now.phones ? 1 : 0) - worn) * (1 - Math.exp(-dt * 11));
    // Taking them off or putting them on, his hands go with them.
    const grab =
      ease(music.off / 0.18) * (1 - ease((music.off - 0.84) / 0.16)) * worn;
    hieu.phones(
      worn,
      clamp((music.off - 0.2) / 0.62),
      grab,
      now.free ? grab * k : 0,
    );
    set.rotation.y = mix(turn0, now.turn, k);
    set.position.set(
      mix(at0[0], now.at[0], k),
      mix(at0[1], now.at[1], k),
      mix(at0[2], now.at[2], k),
    );
    // The head goes after the mouse, softly.
    const f = 1 - Math.exp(-dt * 4);
    look.x += (look.tx - look.x) * f;
    look.y += (look.ty - look.y) * f;
    const follow = mix(look0, now.look, k);
    const p: Pose = {
      ...pose,
      head: [
        pose.head[0] + look.y * 0.2 * follow,
        pose.head[1] + look.x * 0.4 * follow,
        pose.head[2],
      ],
    };
    if (t > blinkAt + 0.16) blinkAt = t + 2 + Math.random() * 3;
    const b = t - blinkAt;
    hieu.gaze(look.x, -look.y);
    hieu.apply(p, b > 0 ? Math.sin((b / 0.16) * Math.PI) : 0);
    now.hold?.(hieu.held, hieu.cups);
    odd = !odd;
    renderer.shadowMap.needsUpdate =
      odd || dt === 0 || dt > 0.025 || !!from || !!now.arriving?.();
    renderer.render(world, camera);
  };

  return {
    draw,
    /** Walking in, or between scenes: not the time for heavy work. */
    busy: () => !!from || !!now.arriving?.(),
    /** Small movements only: half the pictures will do. */
    calm: () =>
      !from &&
      !now.arriving?.() &&
      (name === "work" || name === "study") &&
      music.off === bareNow() &&
      Math.abs(look.tx - look.x) + Math.abs(look.ty - look.y) < 0.02,
    /** WebGL taken away by the browser, for now or for good. */
    lost: () => renderer.getContext().isContextLost(),
    /** Straight to where the scene comes to rest. */
    settle() {
      now.arrived?.();
      music.off = bareNow();
      draw(0);
      for (let i = 0; from && i < 60; i++) draw(0.1);
    },
    /** CSS px. The figure keeps its size whatever the box's shape. */
    resize(w: number, h: number, dpr: number) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Small in the card, with air all round: 4.7 units up, 3.7 across.
      const tall = tallOf(camera.aspect);
      const d = tall / 2 / Math.tan((10 * Math.PI) / 180);
      const up = 0.17;
      camera.position.set(0, 1.27 + Math.sin(up) * d, Math.cos(up) * d);
      camera.lookAt(0, 1.27, 0);
      camera.updateProjectionMatrix();
      // (a wide one: his shadow walks in with him)
      const half = halfOf(camera.aspect);
      key.shadow.camera.right = half > 2.4 ? half : 2;
      key.shadow.camera.updateProjectionMatrix();
    },
    show(n: SceneName) {
      if (n === name) return;
      name = n;
      if (was) gone(was);
      const m = from ? inOut(clamp(since / MOVE)) : 1;
      look0 = mix(look0, now.look, m);
      began = t;
      from = pose;
      was = now;
      turn0 = set.rotation.y;
      at0 = [set.position.x, set.position.y, set.position.z];
      left = was.props.children.map((c) => c.userData.last ?? 1);
      now = sceneOf(n);
      popped(now.props, () => 0);
      now.props.visible = true;
      since = 0;
    },
    /** Sound off: the headphones come down round his neck. On: back on.
     *  `atOnce`: nobody sees him. */
    quiet(off: boolean, atOnce: boolean) {
      quiet = off;
      if (atOnce) music.off = bareNow();
    },
    /** Where the mouse is from him, -1 … 1. */
    look(x: number, y: number) {
      look.tx = x;
      look.ty = y;
    },
    /** Shaders ready before the first picture. */
    ready: () => renderer.compileAsync(world, camera),
    /** Photographs him for the brick breaker (HERO), `h` px high. Drawn on
     *  the same canvas and drawn over before anyone sees it. */
    portraits(h: number) {
      const w = Math.round(h * HERO.shape);
      const ratio = renderer.getPixelRatio();
      const lens = new PerspectiveCamera(10, HERO.shape, 1, 40);
      // From the soles to just into the hair, for the paddle to rest on.
      const tall = 2.5;
      const d = tall / 2 / Math.tan((5 * Math.PI) / 180);
      lens.position.set(0, tall / 2 - 0.01, d);
      const hidden = [floor, now.props, was?.props].filter((o) => o?.visible);
      hidden.forEach((o) => o && (o.visible = false));
      hieu.phones(0, 0);
      set.position.set(0, 0, 0);
      renderer.shadowMap.needsUpdate = true;
      const shoot = (side: number, i: number) => {
        const w0 = (i / HERO.steps) * Math.PI * 2;
        const s = Math.sin(w0) * Math.abs(side);
        const c = Math.cos(w0) * Math.abs(side);
        set.rotation.y = side * 0.6;
        hieu.gaze(0, 0);
        hieu.apply(
          {
            ...REST,
            hip: [0, 0.6 + Math.abs(c) * 0.02, 0],
            lean: [Math.abs(side) * 0.05, 0, 0],
            head: [-0.04, side * -0.25, s * 0.02],
            left: [0.74, 1.5 + s * 0.03, 0.2],
            right: [-0.74, 1.5 - s * 0.03, 0.2],
            footL: [0.17, Math.max(0, s) * 0.17, c * 0.24],
            footR: [-0.17, Math.max(0, -s) * 0.17, -c * 0.24],
            elbow: 1,
            smile: 0.5,
          },
          0,
        );
        renderer.shadowMap.needsUpdate = true;
        renderer.setViewport(0, 0, w / ratio, h / ratio);
        renderer.render(world, lens);
        // (WebGL counts from the bottom, pictures from the top)
        return createImageBitmap(canvas, 0, canvas.height - h, w, h);
      };
      const run = (side: number) =>
        Array.from({ length: HERO.steps }, (_, i) => shoot(side, i));
      const all = [shoot(0, 0), ...run(1), ...run(-1)];
      renderer.setViewport(0, 0, canvas.width / ratio, canvas.height / ratio);
      hidden.forEach((o) => o && (o.visible = true));
      draw(0);
      return Promise.all(all);
    },
    /** Makes one more scene and hands it to the GPU, too small to see, so
     *  that going there never waits. False when they're all there. */
    async warm(of = Object.keys(make) as SceneName[]) {
      const n = of.find((k) => !made[k]);
      if (!n) return false;
      const s = sceneOf(n);
      const { props } = s;
      await renderer.compileAsync(props, camera, world);
      if (s === now || s === was) return true; // (gone there meanwhile)
      props.visible = true;
      props.scale.setScalar(1e-4);
      draw(0);
      props.visible = false;
      props.scale.setScalar(1);
      return true;
    },
  };
}
export type Stage = ReturnType<typeof createStage>;
