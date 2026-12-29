import {
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  Group,
  LatheGeometry,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NearestFilter,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  clay,
  FOG,
  INK,
  mesh,
  ORANGE,
  PAPER,
  type Pose,
  shade,
  STONE,
  type V3,
} from "./hieu";
import { ball, carve, block, limb, melt, rope, sculpt } from "./sculpt";

// What he's up to on each page. A scene is its props and, for any moment t
// (s), the pose he's in; the stage moves him from one to the next.

export type SceneName = "work" | "study" | "about" | "gallery" | "play";
export type ToyScene = {
  /** Popped in and out one after another. */
  props: Group;
  turn: number; // the whole set's turn, rad
  at: V3; // …and where it stands
  phones: boolean;
  look: number; // how far the head follows the mouse
  frame: (t: number) => Pose;
};

const { sin, cos, PI, abs, max, min } = Math;
const box = (w: number, h: number, d: number, r = 0.03) =>
  new RoundedBoxGeometry(w, h, d, 3, min(r, w / 2, h / 2, d / 2));
const rod = (r: number, h: number) => new CylinderGeometry(r, r, h, 20);
const group = (...o: (Mesh | Group)[]) => {
  const g = new Group();
  g.add(...o);
  return g;
};
const smooth = (a: number, b: number, x: number) => {
  const k = max(0, min(1, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

const REST: Pose = {
  hip: [0, 0.62, 0],
  lean: [0, 0, 0],
  head: [0, 0, 0],
  left: [0.46, 0.74, 0.14],
  right: [-0.46, 0.74, 0.14],
  leftTurn: [0, 0, 0],
  rightTurn: [0, 0, 0],
  footL: [0.18, 0, 0.02],
  footR: [-0.18, 0, 0.02],
  toes: 0,
  knee: [0.25, 0, 1],
  elbow: 0.8,
  smile: 0,
  peer: 0,
};

export function createScenes(): Record<SceneName, () => ToyScene> {
  // One clay of each colour, shared.
  const tones: Record<string, Material> = {};
  const c = (color: string) => (tones[color] ??= clay(color));

  const mug = (color: string) => {
    const g = group(
      mesh(
        new LatheGeometry(
          [
            [0, 0],
            [0.075, 0],
            [0.092, 0.015],
            [0.1, 0.17],
            [0.094, 0.18],
            [0.086, 0.17],
            [0.082, 0.13],
            [0, 0.13],
          ].map(([x, y]) => new Vector2(x, y)),
          32,
        ),
        c(color),
      ),
      mesh(
        new CylinderGeometry(0.082, 0.082, 0.006, 24),
        c(STONE),
        [0, 0.137, 0],
      ),
      mesh(new TorusGeometry(0.05, 0.017, 10, 24), c(color), [0.115, 0.09, 0]),
    );
    return g;
  };
  const steam = () => {
    const g = new Group();
    const m = c(PAPER);
    for (let i = 0; i < 3; i++)
      g.add(mesh(new SphereGeometry(0.05, 14, 12), m));
    return {
      g,
      tick(t: number) {
        g.children.forEach((p, i) => {
          const k = (t / 2.6 + i / 3) % 1;
          p.position.set(sin(k * 5 + i) * 0.035, 0.18 + k * 0.4, 0);
          p.scale.setScalar(max(0.001, sin(k * PI) * (0.7 + k * 0.6)));
        });
      },
    };
  };

  // ── Work: at the desk, typing, headphones on ──
  const work = (): ToyScene => {
    const props = new Group();
    const desk = group(
      mesh(box(1.5, 0.075, 0.8, 0.037), c(PAPER), [0, 0.86, 0.62]),
    );
    for (const x of [-0.64, 0.64])
      for (const z of [0.32, 0.92])
        desk.add(mesh(rod(0.038, 0.83), c(PAPER), [x, 0.415, z]));
    const stool = group(
      mesh(
        sculpt(
          ball([0, 0, 0], [0.33, 0.1, 0.33]),
          [-0.4, -0.16, -0.4],
          [0.4, 0.16, 0.4],
          0.05,
        ),
        c(STONE),
        [0, 0.5, -0.14],
      ),
      mesh(rod(0.045, 0.45), c(PAPER), [0, 0.24, -0.14]),
      mesh(
        new CylinderGeometry(0.2, 0.23, 0.045, 32),
        c(PAPER),
        [0, 0.025, -0.14],
      ),
    );
    const lid = group(
      mesh(box(0.66, 0.43, 0.03, 0.015), c(STONE), [0, 0.215, 0]),
      mesh(
        box(0.6, 0.37, 0.006, 0.003),
        clay("#ffffff", 0.4),
        [0, 0.22, -0.016],
      ),
      mesh(
        new CylinderGeometry(0.05, 0.05, 0.012, 24),
        c(PAPER),
        [0, 0.225, 0.016],
        [PI / 2, 0, 0],
      ),
    );
    lid.position.set(0, 0.915, 0.79);
    lid.rotation.x = 0.28;
    const laptop = group(
      mesh(box(0.66, 0.03, 0.44, 0.014), c(STONE), [0, 0.913, 0.57]),
      mesh(box(0.56, 0.008, 0.2, 0.004), c(INK), [0, 0.93, 0.6]),
      lid,
    );
    const cup = mug(PAPER);
    const puff = steam();
    cup.add(puff.g);
    cup.position.set(-0.55, 0.897, 0.62);
    cup.rotation.y = PI;
    props.add(desk, stool, laptop, cup);
    return {
      props: shade(props),
      turn: -0.58,
      at: [0.06, 0, -0.2],
      phones: true,
      look: 0.55,
      frame(t) {
        puff.tick(t);
        // Bursts of typing, with a breath in between; nodding to the music.
        const busy = smooth(-0.35, 0.1, sin(t * 0.9));
        const key = (o: number) => max(0, sin(t * 12 + o)) * 0.045 * busy;
        const nod = sin(t * 2.4);
        return {
          ...REST,
          hip: [0, 0.68 + abs(nod) * 0.008, -0.12],
          lean: [0.13 + busy * 0.03, 0, sin(t * 1.2) * 0.008],
          head: [0.07 + nod * 0.018, 0.26, sin(t * 1.2) * 0.02],
          left: [0.15 + sin(t * 3) * 0.03 * busy, 0.965 + key(0), 0.45],
          right: [-0.15 + sin(t * 2.3) * 0.03 * busy, 0.965 + key(2.4), 0.45],
          leftTurn: [0.5, 0, 0],
          rightTurn: [0.5, 0, 0],
          footL: [0.2, 0.0, 0.42],
          footR: [-0.2, max(0, sin(t * 2.4)) * 0.03, 0.4],
          elbow: 1,
          smile: 0,
        };
      },
    };
  };

  // ── A case study: a magnifying glass over a floating screen ──
  const study = (): ToyScene => {
    const props = new Group();
    const glass = (color: string, opacity: number) =>
      new MeshStandardMaterial({
        color,
        transparent: true,
        opacity,
        roughness: 0.15,
        emissive: color,
        emissiveIntensity: 0.2,
        depthWrite: false,
      });
    const holo = new Group();
    const parts: [Mesh, number][] = [];
    const part = (
      w: number,
      h: number,
      x: number,
      y: number,
      z: number,
      m: Material,
    ) => {
      const o = mesh(box(w, h, 0.045, 0.022), m, [x, y, z]);
      parts.push([o, z]);
      holo.add(o);
      return o;
    };
    part(1.12, 0.84, 0, 0, 0, glass("#ffffff", 0.6)).renderOrder = 1;
    part(1.0, 0.07, 0, 0.33, 0.06, c(FOG));
    part(0.42, 0.34, -0.29, 0.08, 0.1, c(STONE));
    part(0.46, 0.075, 0.25, 0.205, 0.08, c(FOG));
    part(0.34, 0.05, 0.19, 0.1, 0.08, c(FOG));
    part(0.24, 0.09, 0.14, -0.035, 0.1, c(INK));
    part(0.29, 0.17, -0.355, -0.25, 0.08, c(FOG));
    part(0.29, 0.17, 0, -0.25, 0.11, c(STONE));
    part(0.29, 0.17, 0.355, -0.25, 0.08, c(FOG));
    const lens = group(
      mesh(new TorusGeometry(0.2, 0.034, 14, 44), c(ORANGE)),
      mesh(rod(0.036, 0.3), c(INK), [0, -0.37, 0]),
      mesh(rod(0.026, 0.1), c(STONE), [0, -0.25, 0]),
    );
    const pane = mesh(
      new CylinderGeometry(0.19, 0.19, 0.012, 36),
      glass("#ffffff", 0.25),
    );
    pane.rotation.x = PI / 2;
    lens.add(pane);
    props.add(shade(holo), shade(lens));
    pane.castShadow = false;
    // (it hangs in the air: no shadow under it)
    for (const o of holo.children) o.castShadow = false;
    return {
      props,
      turn: 0,
      at: [-0.02, 0, 0],
      phones: false,
      look: 0.35,
      frame(t) {
        holo.position.set(0.6, 1.24 + sin(t * 1.2) * 0.03, 0.34);
        holo.rotation.set(-0.08, -0.42 + sin(t * 0.6) * 0.06, 0);
        parts.forEach(([o, z], i) => {
          if (i) o.position.z = z + sin(t * 1.4 + i * 0.9) * 0.022;
        });
        // He goes over the screen, then looks up at you through the glass.
        const up = smooth(5.2, 5.9, t % 8.5) * (1 - smooth(7.5, 8.2, t % 8.5));
        const x = -0.02 + sin(t * 0.9) * 0.09;
        const y = 1.22 + sin(t * 1.35) * 0.1;
        const l: V3 = [
          x + (-0.34 - x) * up,
          y + (1.36 - y) * up,
          0.72 + 0.03 * up,
        ];
        lens.position.set(l[0] + 0.02, l[1] + 0.42, l[2] + 0.1);
        lens.rotation.set(0, 0.25 * (1 - up), -0.12 * (1 - up));
        return {
          ...REST,
          hip: [-0.6, 0.6, -0.05],
          lean: [0.2 - 0.12 * up, 0.55 - 0.4 * up, 0],
          head: [0.02 - 0.06 * up, 0.12 - 0.05 * up, 0.08 * up],
          left: l,
          right: [-1.0, 0.78, -0.08],
          leftTurn: [0, 0, 0],
          rightTurn: [0, 0, 0],
          footL: [-0.38, 0, 0.12],
          footR: [-0.78, 0, -0.08],
          elbow: 0.9,
          smile: up * 0.8,
          peer: up,
        };
      },
    };
  };

  // ── About: hello! With a cat ──
  const about = (): ToyScene => {
    const props = new Group();
    const fur = c("#d2d0ce");
    const cream = c(PAPER);
    const loaf = mesh(
      sculpt(
        melt(
          0.12,
          ball([0.06, 0.15, 0], [0.33, 0.165, 0.24]),
          ball([0.24, 0.16, -0.02], [0.18, 0.165, 0.2]),
        ),
        [-0.42, -0.08, -0.36],
        [0.52, 0.42, 0.36],
        0.04,
      ),
      fur,
    );
    const catHead = group(
      mesh(
        sculpt(
          melt(
            0.05,
            ball([0, 0, 0], [0.175, 0.145, 0.15]),
            limb([-0.1, 0.09, 0], [-0.125, 0.17, 0], 0.045, 0.018),
            limb([0.1, 0.09, 0], [0.125, 0.17, 0], 0.045, 0.018),
          ),
          [-0.24, -0.2, -0.2],
          [0.24, 0.24, 0.2],
          0.03,
        ),
        fur,
      ),
      mesh(new SphereGeometry(1, 18, 14), cream, [0, -0.045, 0.1]),
      mesh(new SphereGeometry(0.016, 10, 8), c(INK), [0, -0.018, 0.158]),
    );
    catHead.children[1].scale.set(0.075, 0.05, 0.062);
    for (const s of [-1, 1])
      catHead.add(
        mesh(
          rope(
            [
              [s * 0.05, 0.028, 0.142],
              [s * 0.078, 0.012, 0.139],
              [s * 0.106, 0.028, 0.125],
            ],
            0.008,
            false,
            10,
          ),
          c(INK),
        ),
      );
    const tail = mesh(
      rope(
        [
          [0.3, 0.09, -0.1],
          [0.42, 0.07, 0.08],
          [0.28, 0.06, 0.26],
          [0.04, 0.06, 0.3],
        ],
        0.052,
      ),
      fur,
    );
    const tip = mesh(
      new SphereGeometry(0.053, 16, 12),
      cream,
      [0.04, 0.06, 0.3],
    );
    const cat = group(loaf, catHead, tail, tip);
    cat.position.set(0.6, 0, 0.42);
    cat.rotation.y = -0.15;
    const cup = mug(ORANGE);
    const puff = steam();
    cup.add(puff.g);
    props.add(cat, cup);
    return {
      props: shade(props),
      turn: 0,
      at: [0, 0, -0.05],
      phones: false,
      look: 1,
      frame(t) {
        puff.tick(t);
        const breath = sin(t * 1.6);
        loaf.scale.set(1, 1 + breath * 0.035, 1 + breath * 0.015);
        catHead.position.set(-0.23, 0.17 + breath * 0.006, 0.14);
        catHead.rotation.set(0.12, -0.12, 0.1 + breath * 0.015);
        // Waves for a while, rests the arm, waves again.
        const on = 1 - smooth(3, 3.9, t % 11) + smooth(10.1, 11, t % 11);
        const w = sin(t * 5);
        const left: V3 = [0.4, 1.02 + breath * 0.008, 0.36];
        cup.position.set(left[0] + 0.0, left[1] + 0.0, left[2] + 0.14);
        cup.rotation.y = -0.5;
        return {
          ...REST,
          hip: [-0.06, 0.62 + breath * 0.006, 0],
          lean: [0, 0, -0.035 * on],
          head: [-0.03, 0, 0.09 * on + breath * 0.012],
          left,
          right: [
            -0.5 - 0.36 * on + w * 0.06 * on,
            0.76 + 0.72 * on,
            0.14 + 0.2 * on,
          ],
          leftTurn: [0.2, 0.6, 0],
          rightTurn: [0, PI * on, w * 0.3 * on],
          footL: [0.13, 0, 0.02],
          footR: [-0.25, 0, 0.02],
          elbow: 1,
          smile: on * 0.85,
        };
      },
    };
  };

  // ── Gallery: juggling the shapes ──
  const gallery = (): ToyScene => {
    const props = new Group();
    const toys = [
      mesh(new SphereGeometry(0.15, 28, 20), c(ORANGE)),
      mesh(box(0.25, 0.25, 0.25, 0.06), c(STONE)),
      mesh(new TorusGeometry(0.11, 0.055, 16, 32), c(PAPER)),
    ];
    props.add(...toys);
    // A three-ball cascade: each is held for HOLD beats, then in the air.
    const BEAT = 0.64;
    const HOLD = 1.15;
    const AIR = 3 - HOLD;
    // A hand's way while it holds something: in and down, then up and out.
    const carry = (side: number, k: number): V3 => {
      const w = PI * (1 - k); // from the outside to the inside
      return [side * (0.4 + cos(w) * -0.12), 0.98 - sin(w) * 0.13, 0.5];
    };
    return {
      props: shade(props),
      turn: 0,
      at: [0, 0, -0.05],
      phones: false,
      look: 0.15,
      frame(t) {
        const beat = t / BEAT;
        const eye = [0, 0];
        toys.forEach((o, i) => {
          const p = (((beat - i) % 6) + 6) % 6;
          // Left and right in turn, whichever toy it is.
          const side = (i + (p < 3 ? 0 : 1)) % 2 ? -1 : 1;
          const q = p % 3;
          let at: V3;
          if (q < HOLD) at = carry(side, q / HOLD);
          else {
            const k = (q - HOLD) / AIR;
            const a = carry(side, 1);
            const b = carry(-side, 0);
            at = [a[0] + (b[0] - a[0]) * k, a[1] + 4 * k * (1 - k) * 1.55, 0.5];
            eye[0] += at[0] * (4 * k * (1 - k));
            eye[1] = max(eye[1], 4 * k * (1 - k));
          }
          o.position.set(at[0], at[1] + 0.17, at[2] + 0.02);
          o.rotation.set(t * 2.2 + i, t * 1.7 + i * 2, 0);
        });
        const hand = (side: number): V3 => {
          // Which toy it holds now, or how far back it is to the next.
          const p = (((beat - (side > 0 ? 0 : 1)) % 2) + 2) % 2;
          // (each hand catches every 2 beats)
          if (p < HOLD) return carry(side, p / HOLD);
          const k = smooth(0, 1, (p - HOLD) / (2 - HOLD));
          const a = carry(side, 1);
          const b = carry(side, 0);
          return [a[0] + (b[0] - a[0]) * k, a[1] + 0.03 * sin(k * PI), 0.5];
        };
        const bob = abs(sin((beat * PI) / 1));
        return {
          ...REST,
          hip: [sin(beat * PI) * 0.02, 0.6 + bob * 0.02, 0],
          lean: [-0.03, 0, sin(beat * PI) * 0.025],
          head: [-0.2 - eye[1] * 0.06, eye[0] * 0.5, sin(beat * PI) * 0.03],
          left: hand(1),
          right: hand(-1),
          leftTurn: [-0.9, 0, 0],
          rightTurn: [-0.9, 0, 0],
          footL: [0.21, 0, 0.04],
          footR: [-0.21, 0, 0.04],
          elbow: 1,
          smile: 0.5,
        };
      },
    };
  };

  // ── Start game: in a beanbag with a controller ──
  const play = (): ToyScene => {
    const props = new Group();
    const bag = mesh(
      sculpt(
        carve(
          0.2,
          melt(
            0.25,
            ball([0, 0.27, -0.1], [0.72, 0.34, 0.62]),
            ball([0, 0.62, -0.42], [0.52, 0.45, 0.3]),
          ),
          ball([0, 0.72, 0.12], [0.38, 0.3, 0.42]),
          block([0, -0.3, 0], [2, 0.3, 2], 0.01),
        ),
        [-0.9, -0.1, -0.9],
        [0.9, 1.2, 0.7],
        0.055,
      ),
      c(FOG),
    );
    const pad = group(
      mesh(
        sculpt(
          melt(
            0.08,
            block([0, 0, 0], [0.14, 0.05, 0.035], 0.03),
            limb([-0.13, 0.0, 0], [-0.17, -0.09, 0.0], 0.055, 0.045),
            limb([0.13, 0.0, 0], [0.17, -0.09, 0.0], 0.055, 0.045),
          ),
          [-0.26, -0.18, -0.1],
          [0.26, 0.12, 0.1],
          0.025,
        ),
        c(PAPER),
      ),
    );
    // The console: a little old television, the pixel mascot playing on it.
    const cv = new OffscreenCanvas(64, 48);
    const g2 = cv.getContext("2d")!;
    const tex = new CanvasTexture(cv);
    tex.magFilter = NearestFilter;
    tex.colorSpace = SRGBColorSpace;
    const screen = new Mesh(
      new BoxGeometry(0.5, 0.375, 0.01),
      new MeshBasicMaterial({ map: tex }),
    );
    screen.position.set(-0.06, 0.36, 0.215);
    const tv = group(
      mesh(box(0.78, 0.58, 0.42, 0.09), c(PAPER), [0, 0.36, 0]),
      mesh(box(0.58, 0.45, 0.03, 0.015), c(INK), [-0.06, 0.36, 0.2]),
      mesh(rod(0.035, 0.03), c(STONE), [0.31, 0.46, 0.215], [PI / 2, 0, 0]),
      mesh(rod(0.035, 0.03), c(INK), [0.31, 0.34, 0.215], [PI / 2, 0, 0]),
      mesh(rod(0.03, 0.08), c(INK), [-0.26, 0.04, 0]),
      mesh(rod(0.03, 0.08), c(INK), [0.26, 0.04, 0]),
      screen,
    );
    tv.position.set(0.86, 0, 0.62);
    tv.rotation.y = -0.45;
    tv.scale.setScalar(0.9);
    let drawn = -1;
    const draw = (t: number) => {
      const k = Math.floor(t * 12);
      if (k === drawn) return;
      drawn = k;
      g2.fillStyle = "#303237";
      g2.fillRect(0, 0, 64, 48);
      ["#f6f5f3", "#bdbcbb", "#7d7f85"].forEach((f, r) => {
        g2.fillStyle = f;
        for (let i = 0; i < 6; i++)
          if ((i * 7 + r * 3 + Math.floor(k / 40)) % 5)
            g2.fillRect(3 + i * 10, 4 + r * 5, 8, 3);
      });
      const tri = (n: number, m: number) => abs(((n / m) % 2) - 1);
      const bx = Math.round(4 + tri(k, 31) * 54);
      const by = Math.round(20 + tri(k, 17) * 17);
      const px = max(1, min(49, bx - 6));
      g2.fillStyle = "#fff";
      g2.fillRect(bx, by, 2, 2);
      g2.fillStyle = "#F5845B";
      g2.fillRect(px + 1, 40, 12, 8);
      g2.fillStyle = "#fff";
      g2.fillRect(px, 38, 14, 2);
      g2.fillStyle = "#141414";
      g2.fillRect(px + 4, 42, 2, 2);
      g2.fillRect(px + 8, 42, 2, 2);
      tex.needsUpdate = true;
    };
    props.add(bag, pad, tv);
    shade(props);
    screen.castShadow = false;
    return {
      props,
      turn: 0,
      at: [-0.2, 0, -0.1],
      phones: true,
      look: 0.3,
      frame(t) {
        draw(t);
        const tilt = sin(t * 1.9) * 0.16;
        pad.position.set(0.05, 0.92 + sin(t * 3.8) * 0.012, 0.66);
        pad.rotation.set(-0.25, 0.15, tilt);
        const y = 0.84;
        return {
          ...REST,
          hip: [0, 0.42, -0.08],
          lean: [-0.12, 0.2, tilt * 0.35],
          head: [0.16, 0.2, tilt * 0.6],
          left: [0.33, y + tilt * 0.17, 0.47],
          right: [-0.22, y - tilt * 0.17, 0.5],
          leftTurn: [0, -0.9, 0.15],
          rightTurn: [0, 0.9, -0.15],
          footL: [0.24, 0.1 + max(0, sin(t * 1.5)) * 0.07, 0.74],
          footR: [-0.24, 0.1 + max(0, -sin(t * 1.5)) * 0.07, 0.74],
          toes: -0.5,
          knee: [0.2, 1, 0.3],
          elbow: 0.9,
          smile: 0.6,
        };
      },
    };
  };

  return { work, study, about, gallery, play };
}
