import {
  BufferAttribute,
  Color,
  CylinderGeometry,
  Group,
  LatheGeometry,
  MeshStandardMaterial,
  SphereGeometry,
  Vector2,
} from "three";
import { PAPER, STONE, clay, mesh, type V3 } from "./clay";
import {
  ball,
  block,
  carve,
  limb,
  melt,
  rope,
  sculpt,
  type Sdf,
} from "./sculpt";

// Hiếu's head: a clay toy's, not a portrait. Pale, dots for eyes, a line for
// a mouth; what makes it him is the long oval with a soft jaw, the hair (short
// sides, the top parted on his right and swept over), the square glasses,
// straight along the top, and the short brows set high. Its origin is the neck; the
// crown is at 1.2.

/** The point of `f`'s surface seen from the front at x, y. */
const front = (f: Sdf, x: number, y: number, lift = 0): V3 => {
  let z = 1;
  for (let i = 0; i < 60; i++) z -= f(x, y, z) * 0.8;
  return [x, y, z + lift];
};

/** A line through these points, round at both ends. */
const stroke = (pts: V3[], r: number, m: MeshStandardMaterial, seg = 16) => {
  const g = new Group();
  g.add(mesh(rope(pts, r, false, seg), m));
  for (const p of [pts[0], pts[pts.length - 1]])
    g.add(mesh(new SphereGeometry(r, 12, 8), m, p));
  return g;
};

export function createHead(skin: MeshStandardMaterial) {
  const hairM = clay("#4d4f56");
  const frameM = clay("#383a40");
  const head = new Group();

  // ── face ──
  const plain = melt(
    0.16,
    ball([0, 0.65, -0.03], [0.505, 0.5, 0.5]),
    ball([0, 0.38, 0.03], [0.468, 0.375, 0.45]),
    ball([0, 0.13, 0.08], [0.335, 0.135, 0.31]), // the chin
  );
  const at = (x: number, y: number, lift = 0) => front(plain, x, y, lift);
  const face = melt(
    0.08,
    plain,
    limb([0, -0.24, -0.03], [0, 0.2, -0.05], 0.165),
    ball(at(0, 0.4, 0.014), [0.05, 0.045, 0.058]),
    ball([-0.515, 0.46, -0.04], [0.07, 0.125, 0.085]),
    ball([0.515, 0.46, -0.04], [0.07, 0.125, 0.085]),
  );
  head.add(
    mesh(sculpt(face, [-0.66, -0.34, -0.62], [0.66, 1.2, 0.62], 0.032), skin),
  );

  // ── hair ──
  // One piece of clay: close to the head at the sides, swelling without a
  // ledge into a top parted on his right and swept over to his left.
  const ease = (a: number, b: number, v: number) => {
    const t = Math.min(Math.max((v - a) / (b - a), 0), 1);
    return t * t * (3 - 2 * t);
  };
  const sides = ball([0, 0.65, -0.045], [0.536, 0.53, 0.53]);
  const crown = ball([0.015, 0.77, -0.07], [0.545, 0.43, 0.525]);
  // the sweep: a long egg, high at the parting, low at his left temple
  const egg = ball([0, 0, 0], [0.5, 0.235, 0.36]);
  const [cl, sl] = [Math.cos(0.25), Math.sin(0.25)];
  const sweep: Sdf = (x, y, z) => {
    const [u, v] = [x - 0.09, y - 0.975];
    return egg(u * cl - v * sl, u * sl + v * cl, z - 0.13);
  };
  // the fringe, hanging over the forehead, and a lock that sticks up
  const fringe = ball([0.1, 0.96, 0.17], [0.37, 0.17, 0.355]);
  const lock = limb([0.12, 1.17, 0.12], [0.31, 1.3, 0.17], 0.075, 0.012);
  const top = melt(0.07, melt(0.1, sweep, fringe), lock);
  const [tight, loose] = [0.05, 0.18].map((k) =>
    melt(k, melt(0.12, sides, crown), top),
  );
  // What of it hangs into the forehead: the fringe's edge, and the temple's
  // on the other side of the parting.
  const hang = ball([0.1, 1.09, 0], [0.4, 0.265, 9]);
  const temple = ball([-0.5, 0.86, 0], [0.235, 0.21, 9]);
  // The forehead's outline from the front: 1 is on it, more is outside.
  const brim = (x: number, y: number) =>
    (Math.abs(x / 0.46) ** 2.5 +
      Math.max((y + x * 0.17 - 0.5) / 0.445, 0) ** 2.5) **
    0.4;
  const hair = carve(
    0.06,
    (x, y, z) => {
      const over = ease(-0.36, -0.1, x); // 0 on the parting's short side
      const d =
        (over < 1 ? tight(x, y, z) * (1 - over) : 0) +
        (over > 0 ? loose(x, y, z) * over : 0);
      if (Math.abs(d) > 0.1) return d;
      // a few broad folds, running with the front edge
      const fold = 1 - Math.cos((brim(x, y) - z * 0.75) * 15);
      return d + 0.012 * fold * over * ease(0.7, 0.95, y) * ease(-0.7, 0, z);
    },
    (x, y, z) =>
      Math.max(
        (brim(x, y) - 1) * 0.42,
        0.1 - z,
        -hang(x, y, 0),
        -temple(x, y, 0),
      ), // forehead
    // sideburns, round the ears, down to the nape
    (x, y, z) => (y - 0.545 + ease(0, -0.36, z) * 0.225) * 0.85,
    ball([-0.55, 0.47, -0.04], [0.13, 0.17, 0.125]),
    ball([0.55, 0.47, -0.04], [0.13, 0.17, 0.125]),
  );
  /** What glasses and headphones lie on. */
  const worn: Sdf = (x, y, z) => Math.min(hair(x, y, z), face(x, y, z));
  const locks = sculpt(hair, [-0.66, 0.24, -0.68], [0.7, 1.4, 0.64], 0.026);
  // Short below, where the skin shows through: a paler clay, softly joined.
  const p = locks.getAttribute("position");
  const [long, shaved] = [new Color("#50525a"), new Color("#707178")];
  const tint = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++)
    shaved
      .clone()
      .lerp(long, ease(0.7, 0.84, p.getY(i)))
      .toArray(tint, i * 3);
  locks.setAttribute("color", new BufferAttribute(tint, 3));
  const locksM = clay("#ffffff");
  locksM.vertexColors = true;
  head.add(mesh(locks, locksM));

  // ── eyes: two dots ──
  const lids: Group[] = [];
  for (const s of [-1, 1]) {
    const eye = new Group();
    eye.position.set(...at(s * 0.195, 0.53));
    eye.rotation.y = s * 0.28;
    const look = new Group();
    const dot = mesh(new SphereGeometry(1, 20, 16), frameM);
    dot.scale.set(0.045, 0.056, 0.025);
    look.add(dot);
    eye.add(look);
    head.add(eye);
    lids.push(eye);
  }

  // ── brows: two short arches, well up: at ease ──
  for (const s of [-1, 1])
    head.add(
      stroke(
        [
          at(s * 0.155, 0.744, 0.006),
          at(s * 0.182, 0.756, 0.006),
          at(s * 0.232, 0.756, 0.006),
          at(s * 0.262, 0.742, 0.006),
        ],
        0.0165,
        hairM,
      ),
    );

  // ── glasses: thin, the top edge heavier ──
  // Two flat lenses, a little turned, just clear of the eyes; only the arms
  // lie on the skin.
  const [cx, cy] = [0.216, 0.521]; // a lens's middle
  const TOP = cy + 0.127;
  const HINGE = 0.41;
  const TURN = 0.26;
  const mid = at(cx, cy)[2] + 0.034;
  const lens = (x: number, y: number): V3 => {
    // (rounded where the two meet, over the nose)
    const far = Math.hypot(x, 0.05);
    return [x, y, mid - (far - cx) * Math.tan(TURN)];
  };
  for (const s of [-1, 1]) {
    // Straight along the top, narrower and round at the foot.
    const edge = Array.from({ length: 32 }, (_, i): V3 => {
      const w = (i / 32) * Math.PI * 2;
      const c = Math.cos(w);
      const q = Math.sin(w);
      const y = Math.sign(q) * Math.abs(q) ** (q > 0 ? 0.3 : 0.75);
      const x =
        Math.sign(c) * Math.abs(c) ** (q > 0 ? 0.3 : 0.6) * (0.176 + y * 0.018);
      return lens(s * (cx + x), cy + y * 0.13);
    });
    // The arm: straight from the hinge to where it meets the temple, then
    // lying on it to the ear.
    const hinge = lens(HINGE, TOP);
    const from = Math.atan2(hinge[0], hinge[2]);
    const skull = Array.from({ length: 20 }, (_, i): V3 => {
      const k = (i + 1) / 20;
      const a = from + (1.68 - from) * k;
      const y = TOP - 0.052 * k;
      let r = 1;
      for (let n = 0; n < 60; n++)
        r -= worn(Math.sin(a) * r, y, Math.cos(a) * r) * 0.6;
      r += 0.008;
      return [Math.sin(a) * r, y, Math.cos(a) * r];
    });
    // (it meets it at the point farthest out, seen from the hinge)
    const spread = skull.map(([x, , z]) =>
      Math.atan2(x - hinge[0], hinge[2] - z),
    );
    const meets = spread.indexOf(Math.max(...spread.slice(2)));
    const arm = [hinge, ...skull.slice(meets)].map(([x, y, z]): V3 => [
      s * x,
      y,
      z,
    ]);
    head.add(
      mesh(rope(edge, 0.0145, true, 80), frameM),
      stroke(arm, 0.014, frameM, 40),
    );
  }
  // One bar along the top of both.
  head.add(
    stroke(
      Array.from({ length: 13 }, (_, i) => lens((i / 6 - 1) * HINGE, TOP)),
      0.021,
      frameM,
      64,
    ),
  );

  // ── mouth: a small smile, or a little open ──
  const lineM = clay("#8a5546");
  const smile = stroke(
    [
      at(-0.074, 0.28, 0.004),
      at(-0.036, 0.252, 0.004),
      at(0.036, 0.252, 0.004),
      at(0.074, 0.28, 0.004),
    ],
    0.013,
    lineM,
  );
  // (a half-moon, flat on top, the edge of the upper teeth showing)
  const grin = new Group();
  grin.position.set(...at(0, 0.285, -0.012));
  grin.rotation.x = 0.2;
  const half = (r: V3, ...cut: Sdf[]) =>
    sculpt(
      carve(
        0.012,
        ball([0, 0, 0], r),
        block([0, 0.2, 0], [1, 0.2, 1], 0.01),
        ...cut,
      ),
      [-0.16, -0.15, -0.075],
      [0.16, 0.05, 0.075],
      0.009,
    );
  grin.add(
    mesh(half([0.13, 0.12, 0.05]), clay("#8f5648")),
    mesh(
      half([0.119, 0.111, 0.0545], block([0, -0.23, 0], [1, 0.2, 1], 0.008)),
      clay(PAPER),
      [0, -0.004, 0], // (under the lip: level with it, the two would flicker)
    ),
  );
  head.add(smile, grin);

  // ── headphones, for work and play ──
  const phones = new Group();
  // The band lies on the hair, pressed in a little: its line is the head's own
  // outline, evened out, from one ear over the top to the other.
  const Z = -0.05;
  const reach = Array.from({ length: 33 }, (_, i) => {
    const a = 0.12 + (i / 32) * (Math.PI - 0.24);
    let r = 1.1;
    for (let n = 0; n < 60; n++)
      r -= worn(Math.cos(a) * r, 0.6 + Math.sin(a) * r, Z) * 0.6;
    return { a, r };
  });
  for (let n = 0; n < 4; n++)
    for (let i = 1; i < 32; i++)
      reach[i].r = (reach[i - 1].r + reach[i].r * 2 + reach[i + 1].r) / 4;
  const [CUP_X, CUP_Y] = [0.565, 0.465];
  phones.add(
    mesh(
      rope(
        [
          [CUP_X + 0.03, CUP_Y, Z],
          ...reach.map(({ a, r }): V3 => [
            Math.cos(a) * (r + 0.022),
            0.6 + Math.sin(a) * (r + 0.022),
            Z,
          ]),
          [-CUP_X - 0.03, CUP_Y, Z],
        ],
        0.038,
        false,
        72,
      ),
      clay(PAPER),
    ),
  );
  // Each cup closes over the whole ear: a cushion sunk into the side of the
  // head, a rounded shell on it, both leaning in with the cheek.
  const shell = new LatheGeometry(
    [
      new Vector2(0.15, -0.012),
      ...Array.from({ length: 17 }, (_, i) => {
        const a = (i / 16) * (Math.PI / 2);
        return new Vector2(0.172 * Math.cos(a) ** 0.6, 0.095 * Math.sin(a));
      }),
    ],
    40,
  );
  const cushion = new CylinderGeometry(0.158, 0.158, 0.16, 40);
  const [shellM, cushionM] = [clay(STONE), clay("#a3a2a2")];
  for (const s of [-1, 1]) {
    const cup = new Group();
    cup.add(mesh(shell, shellM), mesh(cushion, cushionM, [0, -0.08, 0]));
    cup.position.set(s * CUP_X, CUP_Y, Z);
    cup.rotation.z = -s * (Math.PI / 2 + 0.1);
    cup.scale.x = 1.1; // (its height, turned like this)
    phones.add(cup);
  }
  head.add(phones);

  return {
    head,
    phones,
    /** Where the eyes look: -1 … 1 each way. */
    gaze(x: number, y: number) {
      for (const l of lids) l.children[0].position.set(x * 0.022, y * 0.01, 0);
    },
    /** smile: 0 calm … 1 open; peer: his left eye large, behind a glass;
     *  shut: eyes kept closed, a heavier line than in a blink. */
    express(blink: number, open: number, peer: number, shut = 0) {
      lids.forEach((l, i) => {
        l.scale.setScalar(i ? 1 + peer * 0.75 : 1);
        l.scale.y *= Math.max(0.12 + shut * 0.12, 1 - blink);
      });
      grin.scale.set(0.8 + 0.2 * open, 0.35 + open * 0.75, 1);
      grin.visible = open > 0.3;
      smile.visible = !grin.visible;
    },
  };
}
