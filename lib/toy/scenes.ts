import {
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NearestFilter,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  clay,
  FOG,
  INK,
  mesh,
  ORANGE,
  PAPER,
  shade,
  STONE,
  type V3,
} from "./clay";
import { ARRIVED, arrival } from "./arrive";
import { GRIP_TURN, type Pose } from "./hieu";
import { ball, carve, block, limb, melt, rope, sculpt } from "./sculpt";

// What he's up to on each page. A scene is its props and, for any moment t
// (s), the pose he's in; the stage moves him from one to the next.

export type SceneName =
  "work" | "study" | "about" | "gallery" | "play" | "music";
export type ToyScene = {
  /** Popped in and out one after another. */
  props: Group;
  turn: number; // the whole set's turn, rad
  at: V3; // …and where it stands
  /** Headphones, on or round his neck by the sound; "always": on his ears. */
  phones: boolean | "always";
  /** Both hands may go to the headphones (else his left one is busy). */
  free?: boolean;
  look: number; // how far the head follows the mouse
  frame: (t: number) => Pose;
  /** At his place already: no walking in (any more). */
  arrived?: () => void;
  arriving?: () => boolean;
  /** Once he's posed: puts what his left hand holds where that hand is now.
   *  `cups`: his headphones' two, the right one first. */
  hold?: (fist: Vector3, cups: Vector3[]) => void;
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

export const REST: Pose = {
  stand: [0, 0, 0],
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
  grip: 0,
  tip: 0,
  shut: 0,
};

/** `arrive`: he isn't at his desk yet, and walks in (arrive.ts), after so
 *  many s; null: he's there. `sound.off`: 0 headphones on … 1 round his neck
 *  (the stage moves it). */
export function createScenes(
  arrive: number | null,
  sound: { off: number },
): Record<SceneName, () => ToyScene> {
  // One clay of each colour, shared.
  const tones: Record<string, Material> = {};
  const c = (color: string) => (tones[color] ??= clay(color));

  const HANDLE = 0.062;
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
      mesh(
        new TorusGeometry(HANDLE, 0.016, 10, 28),
        c(color),
        [0.118, 0.092, 0],
      ),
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

  /** The bitten apple on the laptop's lid, `h` high with its leaf. */
  const apple = (h: number) => {
    const body = new Shape()
      .moveTo(0, 20)
      .bezierCurveTo(6, 20, 14, 27, 22, 27)
      .bezierCurveTo(31, 27, 38, 22, 41, 16)
      .bezierCurveTo(22, 7, 22, -14, 43, -21) // the bite
      .bezierCurveTo(37, -36, 27, -50, 17, -50)
      .bezierCurveTo(10, -50, 7, -46, 0, -46)
      .bezierCurveTo(-7, -46, -10, -50, -17, -50)
      .bezierCurveTo(-30, -50, -43, -26, -43, -6)
      .bezierCurveTo(-43, 15, -31, 27, -20, 27)
      .bezierCurveTo(-12, 27, -6, 20, 0, 20);
    const leaf = new Shape()
      .moveTo(0, 27)
      .bezierCurveTo(-1, 39, 9, 49, 20, 50)
      .bezierCurveTo(21, 38, 12, 28, 0, 27);
    return new ExtrudeGeometry([body, leaf], {
      depth: 9,
      bevelEnabled: false,
      curveSegments: 10,
    }).scale(h / 100, h / 100, h / 100);
  };

  // ── Work: at the desk, typing, headphones on ──
  let arriving = arrive !== null;
  const lead = arrive ?? 0;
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
      mesh(apple(0.1), c(PAPER), [0, 0.225, 0.013]),
    );
    const LID = 0.915;
    lid.position.set(0, LID, 0.79);
    const OPEN = 0.28;
    const SHUT = -PI / 2 + 0.03;
    lid.rotation.x = OPEN;
    const laptop = group(
      mesh(box(0.66, 0.03, 0.44, 0.014), c(STONE), [0, 0.913, 0.57]),
      mesh(box(0.56, 0.008, 0.2, 0.004), c(INK), [0, 0.93, 0.6]),
      lid,
    );
    const cup = mug(ORANGE); // (the one he holds at About)
    const puff = steam();
    cup.add(puff.g);
    // On his left, where the lid doesn't hide it, clear of his elbow.
    cup.position.set(0.53, 0.897, 0.78);
    cup.rotation.y = -0.35;
    props.add(desk, stool, laptop, cup);
    const typing = (t: number): Pose => {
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
    };
    const settled = () => {
      arriving = false;
      stool.position.z = 0;
      lid.rotation.x = OPEN;
      lid.position.y = LID;
    };
    return {
      props: shade(props),
      turn: -0.58,
      at: [0.06, 0, -0.2],
      phones: true,
      free: true,
      look: 0.55,
      frame(t) {
        puff.tick(t);
        if (!arriving) return typing(t);
        if (t >= ARRIVED + lead) {
          settled();
          return typing(t);
        }
        const a = arrival(t - lead, REST, typing(t));
        stool.position.z = a.stool;
        lid.rotation.x = SHUT + (OPEN - SHUT) * a.open;
        lid.position.y = LID + 0.032 * (1 - a.open); // (on the keys)
        return a.pose;
      },
      arrived: settled,
      arriving: () => arriving,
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
          y + (1.31 - y) * up,
          0.72 + 0.03 * up,
        ];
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
          smile: up * 0.5,
          peer: up,
          grip: 1,
        };
      },
      hold(fist) {
        const shaft = new Vector3(0, -0.4, 0);
        lens.position.copy(fist).sub(shaft.applyEuler(lens.rotation));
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
    // Her eyes: open, and for a moment shut.
    const open = new Group();
    const shut = new Group();
    for (const s of [-1, 1]) {
      const eye = mesh(new SphereGeometry(1, 16, 12), c(INK));
      eye.position.set(s * 0.078, 0.022, 0.13);
      eye.scale.set(0.017, 0.022, 0.012);
      eye.rotation.y = s * 0.5;
      open.add(
        eye,
        mesh(new SphereGeometry(0.005, 8, 6), clay("#ffffff", 0.6), [
          s * 0.078 - 0.005,
          0.031,
          0.142,
        ]),
      );
      shut.add(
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
    }
    catHead.add(open, shut);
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
    // The tail moves from its root on: the nearer the tip, the further.
    const tailAt = tail.geometry.getAttribute("position");
    const tailWas = tailAt.array.slice();
    const tailUv = tail.geometry.getAttribute("uv");
    const wag = (t: number) => {
      const swing = 0.5 - 0.5 * cos(t * 1.7);
      const lift = 0.5 - 0.5 * cos(t * 1.7 + 0.9 + sin(t * 0.6) * 0.5);
      const by = (k: number) => [
        k * k * lift * 0.11,
        k * k * (swing * 0.13 - 0.005),
      ];
      for (let i = 0; i < tailAt.count; i++) {
        const [up, out] = by(tailUv.getX(i));
        tailAt.setY(i, tailWas[i * 3 + 1] + up);
        tailAt.setZ(i, tailWas[i * 3 + 2] + out);
      }
      tailAt.needsUpdate = true;
      const [up, out] = by(1);
      tip.position.set(0.04, 0.06 + up, 0.3 + out);
    };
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
        wag(t);
        // A blink every few seconds, now and then a long, contented one.
        const b = t % 7.4;
        shut.visible =
          (b > 1.6 && b < 1.76) ||
          (b > 1.94 && b < 2.08) ||
          (b > 5.2 && b < 6.1);
        open.visible = !shut.visible;
        // Waves for a while, rests the arm, waves again.
        const on = 1 - smooth(3, 3.9, t % 11) + smooth(10.1, 11, t % 11);
        const w = sin(t * 5);
        const left: V3 = [0.52, 1.0 + breath * 0.008, 0.36];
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
          leftTurn: [0, 0, 0],
          grip: 1,
          rightTurn: [0, PI * on, w * 0.3 * on],
          footL: [0.13, 0, 0.02],
          footR: [-0.25, 0, 0.02],
          elbow: 1,
          smile: on * 0.5,
        };
      },
      hold(fist) {
        // By its handle.
        cup.rotation.y = GRIP_TURN;
        const bar = new Vector3(0.118 + HANDLE, 0.092, 0);
        cup.position.copy(fist).sub(bar.applyEuler(cup.rotation));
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
    // Juggled, high enough to clear his face: each is held for HOLD beats,
    // then thrown, and flies as a thrown thing does (a parabola).
    const BEAT = 0.72;
    const HIGH = 1.95;
    const HOLD = 1.15;
    const AIR = 3 - HOLD;
    // A hand's way while it holds something: it gives with the catch, then
    // swings up into the throw, a little further in.
    const carry = (side: number, k: number): V3 => [
      side * (0.9 - 0.07 * k),
      1.03 - 0.19 * (1 - abs(2 * k - 1) ** 2.4),
      0.32,
    ];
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
            const y = 4 * k * (1 - k);
            // (the two ways pass one before the other, or they'd collide)
            const near = side > 0 ? 0.34 * y ** 0.4 : 0;
            at = [a[0] + (b[0] - a[0]) * k, a[1] + HIGH * y, a[2] + near];
            eye[0] += at[0] * y;
            eye[1] = max(eye[1], y);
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
          return [a[0] + (b[0] - a[0]) * k, a[1] + 0.09 * sin(k * PI), a[2]];
        };
        const bob = abs(sin((beat * PI) / 1));
        return {
          ...REST,
          hip: [sin(beat * PI) * 0.02, 0.6 + bob * 0.02, 0],
          lean: [-0.03, 0, sin(beat * PI) * 0.025],
          head: [-0.2 - eye[1] * 0.06, eye[0] * 0.3, sin(beat * PI) * 0.03],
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
        c(ORANGE),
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
      phones: "always",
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
          smile: 0.5,
        };
      },
    };
  };

  // ── The record player: a coffee in his hand; music on, he listens ──
  const music = (): ToyScene => {
    const props = new Group();
    const pouf = mesh(
      new LatheGeometry(
        [
          [0, 0],
          [0.36, 0],
          [0.42, 0.03],
          [0.45, 0.1],
          [0.46, 0.2],
          [0.45, 0.3],
          [0.41, 0.37],
          [0.34, 0.4],
          [0, 0.41],
        ].map(([x, y]) => new Vector2(x, y)),
        48,
      ),
      c(FOG),
      [0, 0, -0.1],
    );
    const cup = mug(ORANGE);
    const puff = steam();
    cup.add(puff.g);
    // With the music on, notes come out of his headphones, left and right.
    const ink = c(INK);
    const head = (x: number, y = 0) => {
      const o = mesh(
        new SphereGeometry(1, 20, 14),
        ink,
        [x, y, 0],
        [0, 0, 0.4],
      );
      o.scale.set(0.066, 0.049, 0.04);
      return o;
    };
    const stem = (x: number, y = 0) =>
      mesh(rod(0.0125, 0.21), ink, [x + 0.053, y + 0.115, 0]);
    const quaver = () =>
      group(
        head(0),
        stem(0),
        mesh(
          rope(
            [
              [0.053, 0.215, 0],
              [0.085, 0.165, 0],
              [0.125, 0.135, 0],
              [0.112, 0.075, 0],
            ],
            0.016,
            false,
            16,
          ),
          ink,
        ),
      );
    const pair = () =>
      group(
        head(-0.085, -0.012),
        head(0.085, 0.012),
        stem(-0.085, -0.012),
        stem(0.085, 0.012),
        mesh(
          box(0.198, 0.042, 0.03, 0.012),
          ink,
          [0.053, 0.215, 0],
          [0, 0, 0.14],
        ),
      );
    const air = new Group();
    const notes = [quaver(), pair(), pair(), quaver()].map((g) => {
      air.add(g);
      return { g, n: 0, from: new Vector3(), up: false };
    });
    props.add(pouf, cup, air);
    shade(props);
    air.traverse((o) => void (o.castShadow = false));
    const RISE = 4; // s from his ear to nothing
    const BEAT = 4.2; // rad/s: he nods to every other beat
    let tip = 0;
    let time = 0;
    const waft = (t: number, cups: Vector3[]) => {
      // (left, they all draw back to him)
      air.position.copy(cups[0]).lerp(cups[1], 0.5);
      notes.forEach((o, i) => {
        const side = i % 2 ? 1 : -1;
        const at = (t + 0.4) / RISE + i / notes.length;
        const n = Math.floor(at);
        const k = at - n;
        if (n !== o.n) {
          // One more sets out from where that ear is.
          o.n = n;
          o.up = k < 0.1 && sound.off < 0.2;
          o.from.copy(cups[i % 2]);
        }
        o.g.visible = o.up;
        if (!o.up) return;
        // Quick at first, out and up, swaying wider as it goes.
        const far = 1 - (1 - k) ** 1.35;
        o.g.position.set(
          o.from.x +
            side * (0.06 + 0.42 * k ** 0.6) +
            sin(k * 7 + i * 1.9) * (0.02 + k * 0.06),
          o.from.y + 0.06 + far * 1.05,
          o.from.z + 0.04 + k * 0.1,
        );
        o.g.position.sub(air.position);
        o.g.rotation.set(0, 0.25, sin(k * 6 + i) * 0.22 - 0.08);
        o.g.scale.setScalar(
          max(0.001, smooth(0, 0.16, k) * (1 - smooth(0.72, 1, k))) *
            (0.6 + k * 0.35),
        );
      });
    };
    return {
      props,
      turn: -0.12,
      at: [-0.08, 0, -0.1],
      phones: true,
      look: 0.45,
      frame(t) {
        // Listens, a hand on the headphones; then lets go and has a sip.
        const s = t % 13;
        const sip = smooth(6.6, 7.7, s) * (1 - smooth(9.3, 10.4, s));
        const ear = 1 - smooth(5.6, 6.6, s) + smooth(10.6, 11.7, s);
        const { off } = sound;
        const on = (1 - smooth(0, 0.3, off)) * (1 - sip);
        const nod = sin(t * BEAT) * on;
        const swing = sin((t * BEAT) / 2) * on;
        const hand = ear * (1 - smooth(0, 0.2, off));
        const to = (a: V3, b: V3, k: number): V3 => [
          a[0] + (b[0] - a[0]) * k,
          a[1] + (b[1] - a[1]) * k,
          a[2] + (b[2] - a[2]) * k,
        ];
        tip = -0.62 * smooth(0.6, 1, sip);
        time = t;
        puff.tick(t);
        return {
          ...REST,
          hip: [0, 0.575 + abs(nod) * 0.006, -0.1],
          lean: [0.02 + nod * 0.012 + 0.05 * sip, 0, swing * 0.035],
          head: [
            0.05 + nod * 0.06 - 0.12 * smooth(0.6, 1, sip),
            0.06 + 0.2 * sip,
            swing * 0.07 + 0.05 * hand,
          ],
          left: to(
            [0.68, 1.0 + nod * 0.008, 0.3],
            [0.24, 1.47, 0.47 + 0.3 * sin(sip * PI)],
            sip,
          ),
          right: to(
            [-0.27, 0.73, 0.4],
            // (it goes with the head)
            [-0.655 - swing * 0.074, 1.53 - swing * 0.063, 0.0],
            hand,
          ),
          rightTurn: [0, (PI / 2) * hand, 0.25 * hand],
          footL: [0.21, max(0, nod) * 0.045, 0.52],
          footR: [-0.21, 0, 0.48],
          elbow: 1,
          grip: 1,
          tip,
          shut: max(
            smooth(1.6, 1.8, s) * (1 - smooth(5, 5.2, s)) * (off ? 0 : 1),
            sip,
          ),
          smile: 0,
        };
      },
      hold(fist, cups) {
        cup.rotation.set(tip, GRIP_TURN, 0);
        const bar = new Vector3(0.118 + HANDLE, 0.092, 0);
        cup.position.copy(fist).sub(bar.applyEuler(cup.rotation));
        // Steam rises straight up from the rim, however the mug is tipped (low
        // at his lips: clear of his eyes).
        const low = 1 + tip * 0.8;
        puff.g.scale.setScalar(low);
        puff.g.quaternion.copy(cup.quaternion).invert();
        const rim = new Vector3(0, 0.17, 0);
        puff.g.position
          .copy(rim)
          .sub(rim.multiplyScalar(low).applyQuaternion(puff.g.quaternion));
        waft(time, cups);
      },
    };
  };

  return { work, study, about, gallery, play, music };
}
