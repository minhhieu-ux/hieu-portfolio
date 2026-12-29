import {
  BufferAttribute,
  Color,
  CylinderGeometry,
  Group,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
} from "three";
import { ORANGE, PAPER, clay, mesh, type V3 } from "./clay";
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

// Hiếu's head: a clay toy's, not a portrait. Pale and round, dots for eyes, a
// line for a mouth; what makes it him is the hair (short sides, the top
// parted on his right and swept over), the square glasses, heavier along the
// top, and the straight brows. Its origin is the neck; the crown is at 1.2.

/** The point of `f`'s surface seen from the front at x, y. */
const front = (f: Sdf, x: number, y: number, lift = 0): V3 => {
  let z = 1;
  for (let i = 0; i < 60; i++) z -= f(x, y, z) * 0.8;
  return [x, y, z + lift];
};

export function createHead(skin: MeshStandardMaterial) {
  const hairM = clay("#4d4f56");
  const frameM = clay("#383a40");
  const head = new Group();

  // ── face ──
  const plain = melt(
    0.16,
    ball([0, 0.64, -0.03], [0.52, 0.5, 0.5]),
    ball([0, 0.4, 0.04], [0.485, 0.375, 0.45]),
  );
  const at = (x: number, y: number, lift = 0) => front(plain, x, y, lift);
  const face = melt(
    0.08,
    plain,
    limb([0, -0.24, -0.03], [0, 0.2, -0.05], 0.165),
    ball(at(0, 0.415, 0.012), [0.062, 0.05, 0.055]),
    ball([-0.535, 0.47, -0.04], [0.07, 0.125, 0.085]),
    ball([0.535, 0.47, -0.04], [0.07, 0.125, 0.085]),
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
  const [tight, loose] = [0.05, 0.18].map((k) =>
    melt(k, melt(0.12, sides, crown), sweep),
  );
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
    (x, y, z) => Math.max((brim(x, y) - 1) * 0.42, 0.1 - z), // forehead
    // sideburns, round the ears, down to the nape
    (x, y, z) => (y - 0.545 + ease(0, -0.36, z) * 0.225) * 0.85,
    ball([-0.55, 0.47, -0.04], [0.13, 0.17, 0.125]),
    ball([0.55, 0.47, -0.04], [0.13, 0.17, 0.125]),
  );
  const locks = sculpt(hair, [-0.66, 0.24, -0.68], [0.7, 1.34, 0.6], 0.026);
  // Short below, where the skin shows through: a paler clay, softly joined.
  const p = locks.getAttribute("position");
  const [long, shaved] = [new Color("#50525a"), new Color("#828287")];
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

  // ── eyes: two dots with a light in them ──
  const lids: Group[] = [];
  for (const s of [-1, 1]) {
    const eye = new Group();
    eye.position.set(...at(s * 0.192, 0.55));
    eye.rotation.y = s * 0.28;
    const look = new Group();
    const dot = mesh(new SphereGeometry(1, 20, 16), frameM);
    dot.scale.set(0.043, 0.052, 0.024);
    look.add(
      dot,
      mesh(
        new SphereGeometry(0.0125, 10, 8),
        clay("#ffffff", 0.6),
        [-0.013, 0.019, 0.021],
      ),
    );
    eye.add(look);
    head.add(eye);
    lids.push(eye);
  }

  // ── brows: straight, just over the glasses ──
  for (const s of [-1, 1])
    head.add(
      mesh(
        rope(
          [
            at(s * 0.11, 0.75, 0.004),
            at(s * 0.21, 0.758, 0.004),
            at(s * 0.31, 0.732, 0.004),
          ],
          0.019,
          false,
          12,
        ),
        hairM,
      ),
    );

  // ── glasses: thin, the top edge heavier ──
  const lensM = new MeshStandardMaterial({
    color: "#ffffff",
    transparent: true,
    opacity: 0.1,
    depthWrite: false,
  });
  const rimZ = at(0.2, 0.55)[2] + 0.075;
  for (const s of [-1, 1]) {
    const edge = (from: number, to: number, n: number): V3[] =>
      Array.from({ length: n }, (_, i) => {
        const w = from + ((to - from) * i) / (from + 6.2 < to ? n : n - 1);
        const c = Math.cos(w);
        const q = Math.sin(w);
        const e = q > 0 ? 0.48 : 0.66; // rounder at the foot
        const y = Math.sign(q) * Math.abs(q) ** e;
        // (a little narrower at the foot)
        const x = Math.sign(c) * Math.abs(c) ** e * (0.168 + y * 0.014);
        return [x, y * 0.125, 0];
      });
    const rim = new Group();
    rim.position.set(s * 0.204, 0.555, rimZ);
    rim.rotation.y = s * 0.2;
    const glass = mesh(new CylinderGeometry(0.15, 0.15, 0.006, 28), lensM);
    glass.rotation.x = Math.PI / 2;
    glass.scale.set(1.2, 1, 0.8);
    rim.add(
      mesh(rope(edge(0, Math.PI * 2, 28), 0.016, true, 72), frameM),
      mesh(rope(edge(0.3, Math.PI - 0.3, 16), 0.0225, false, 40), frameM),
      glass,
    );
    head.add(rim);
    head.add(
      mesh(
        rope(
          [
            [s * 0.375, 0.64, rimZ - 0.035],
            [s * 0.53, 0.63, 0.27],
            [s * 0.578, 0.6, 0.0],
          ],
          0.014,
          false,
          16,
        ),
        frameM,
      ),
    );
  }
  head.add(
    mesh(
      rope(
        [
          [-0.046, 0.6, rimZ + 0.03],
          [0, 0.618, rimZ + 0.042],
          [0.046, 0.6, rimZ + 0.03],
        ],
        0.015,
        false,
        8,
      ),
      frameM,
    ),
  );

  // ── mouth: a line, or a little open ──
  const lineM = clay("#b5806c");
  const smile = mesh(
    rope(
      [
        at(-0.085, 0.262, 0.002),
        at(-0.04, 0.24, 0.002),
        at(0.04, 0.24, 0.002),
        at(0.085, 0.262, 0.002),
      ],
      0.0135,
      false,
      16,
    ),
    lineM,
  );
  // (a half-moon, flat on top, the edge of the upper teeth showing)
  const grin = new Group();
  grin.position.set(...at(0, 0.29, -0.012));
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
    ),
  );
  head.add(smile, grin);

  // ── headphones, for work and play ──
  const phones = new Group();
  const band = mesh(
    new TorusGeometry(0.62, 0.038, 12, 44, Math.PI),
    clay(PAPER),
    [0, 0.5, -0.06],
  );
  band.scale.set(1.05, 1.31, 1);
  phones.add(band);
  for (const s of [-1, 1])
    phones.add(
      mesh(
        sculpt(
          ball([0, 0, 0], [0.085, 0.18, 0.16]),
          [-0.15, -0.25, -0.25],
          [0.15, 0.25, 0.25],
          0.04,
        ),
        clay(ORANGE),
        [s * 0.635, 0.5, -0.05],
      ),
    );
  head.add(phones);

  return {
    head,
    phones,
    /** Where the eyes look: -1 … 1 each way. */
    gaze(x: number, y: number) {
      for (const l of lids) l.children[0].position.set(x * 0.022, y * 0.01, 0);
    },
    /** smile: 0 calm … 1 open; peer: his left eye large, behind a glass. */
    express(blink: number, open: number, peer: number) {
      lids.forEach((l, i) => {
        l.scale.setScalar(i ? 1 + peer * 0.75 : 1);
        l.scale.y *= Math.max(0.12, 1 - blink);
      });
      grin.scale.set(0.8 + 0.2 * open, 0.35 + open * 0.75, 1);
      grin.visible = open > 0.3;
      smile.visible = !grin.visible;
    },
  };
}
