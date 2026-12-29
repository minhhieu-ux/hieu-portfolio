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
import { createHieu, type Pose } from "./hieu";
import { createScenes, type SceneName, type ToyScene } from "./scenes";

export type { SceneName };

// The set he plays on: one canvas, one WebGL context for the whole visit. He
// goes from one page's scene to the next in place.

const MOVE = 0.75; // s from one scene's pose to the next
const POP = 0.5; // s for a prop to pop in
const STEP = 0.045; // …each this much after the one before

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const inOut = (k: number) =>
  k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
const back = (k: number) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;
const clamp = (x: number) => Math.max(0, Math.min(1, x));

function between(a: Pose, b: Pose, k: number): Pose {
  const o = {} as Record<string, unknown>;
  for (const key of Object.keys(b) as (keyof Pose)[]) {
    const p = a[key];
    const q = b[key];
    o[key] =
      typeof q === "number"
        ? mix(p as number, q, k)
        : q.map((v, i) => mix((p as number[])[i], v, k));
  }
  return o as Pose;
}

export function createStage(canvas: OffscreenCanvas, first: SceneName) {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
  });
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

  const make = createScenes();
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
  hieu.phones.visible = now.phones;
  let was: ToyScene | null = null;
  let from: Pose | null = null;
  let pose: Pose = now.frame(0);
  let turn0 = now.turn;
  let at0 = now.at;
  let since = 0; // s into the change
  let t = 0;
  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  let blinkAt = 2.5;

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

  const draw = (dt: number) => {
    t += dt;
    since += dt;
    const k = from ? inOut(clamp(since / MOVE)) : 1;
    const target = now.frame(t);
    pose = from ? between(from, target, k) : target;
    if (from) {
      popped(now.props, (i) => back(clamp((since - 0.22 - i * STEP) / POP)));
      if (was) {
        popped(was.props, () => 1 - clamp(since / 0.2) ** 2);
        if (since > 0.2) was.props.visible = false;
      }
      if (since > 0.3) hieu.phones.visible = now.phones;
      if (since > MOVE + POP + now.props.children.length * STEP) {
        from = was = null;
        popped(now.props, () => 1);
      }
    }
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
    const p: Pose = {
      ...pose,
      head: [
        pose.head[0] + look.y * 0.2 * now.look,
        pose.head[1] + look.x * 0.4 * now.look,
        pose.head[2],
      ],
    };
    if (t > blinkAt + 0.16) blinkAt = t + 2 + Math.random() * 3;
    const b = t - blinkAt;
    hieu.eyes.position.set(look.x * 0.014, -look.y * 0.01, 0);
    hieu.apply(p, b > 0 ? Math.sin((b / 0.16) * Math.PI) : 0);
    odd = !odd;
    renderer.shadowMap.needsUpdate = odd || dt === 0 || !!from;
    renderer.render(world, camera);
  };

  return {
    draw,
    /** Straight to where the scene comes to rest. */
    settle() {
      draw(0);
      for (let i = 0; from && i < 60; i++) draw(0.1);
    },
    /** CSS px. The figure keeps its size whatever the box's shape. */
    resize(w: number, h: number, dpr: number) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Small in the card, with air all round: 4.7 units up, 3.7 across.
      const tall = Math.max(4.7, 3.7 / camera.aspect);
      const d = tall / 2 / Math.tan((10 * Math.PI) / 180);
      const up = 0.17;
      camera.position.set(0, 1.27 + Math.sin(up) * d, Math.cos(up) * d);
      camera.lookAt(0, 1.27, 0);
      camera.updateProjectionMatrix();
    },
    show(n: SceneName) {
      if (n === name) return;
      name = n;
      if (was) was.props.visible = false;
      from = pose;
      was = now;
      turn0 = set.rotation.y;
      at0 = [set.position.x, set.position.y, set.position.z];
      now = sceneOf(n);
      if (was === now) was = null;
      now.props.visible = true;
      since = 0;
    },
    /** Where the mouse is from him, -1 … 1. */
    look(x: number, y: number) {
      look.tx = x;
      look.ty = y;
    },
    /** Shaders ready before the first picture. */
    ready: () => renderer.compileAsync(world, camera),
  };
}
export type Stage = ReturnType<typeof createStage>;
