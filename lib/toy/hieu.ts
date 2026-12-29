import {
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  Group,
  type Material,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import { ball, block, carve, limb, melt, rope, sculpt } from "./sculpt";

// Hiếu as a clay figure: a big head with swept hair and square glasses, a
// bomber over a tee, trainers.

export type V3 = [number, number, number];

// Matte clay in the page's own greys, so he sits in the card like the rest
// of it. One thing in each scene is the site's orange, nothing else.
export const ORANGE = "#f2590f";
export const PAPER = "#f6f5f3";
export const FOG = "#e6e5e3";
export const STONE = "#c9c8c7";
export const INK = "#43454b";

export const clay = (color: string, glow = 0) =>
  new MeshStandardMaterial({
    color,
    roughness: 1,
    ...(glow && { emissive: color, emissiveIntensity: glow }),
  });

export const shade = <T extends Mesh | Group>(o: T) => {
  o.traverse((m) => {
    if (m instanceof Mesh) m.castShadow = m.receiveShadow = true;
  });
  return o;
};
export const mesh = (g: BufferGeometry, m: Material, at?: V3, turn?: V3) => {
  const o = new Mesh(g, m);
  if (at) o.position.set(...at);
  if (turn) o.rotation.set(...turn);
  return o;
};

const ALONG = 14;
const ROUND = 14;

/** An arm or a leg: a soft tube bent at its joint, remade as it moves. */
class Tube {
  mesh: Mesh;
  end = new Vector3(); // which way it points where it ends
  private pos: BufferAttribute;
  private nor: BufferAttribute;
  private p = new Vector3();
  private t = new Vector3();
  private a = new Vector3();
  private b = new Vector3();
  constructor(
    m: Material,
    private r1: number,
    private r2: number,
    private len: number, // of each half
  ) {
    const g = new BufferGeometry();
    const n = (ALONG + 1) * ROUND;
    this.pos = new BufferAttribute(new Float32Array(n * 3), 3);
    this.nor = new BufferAttribute(new Float32Array(n * 3), 3);
    g.setAttribute("position", this.pos);
    g.setAttribute("normal", this.nor);
    const idx: number[] = [];
    for (let i = 0; i < ALONG; i++)
      for (let j = 0; j < ROUND; j++) {
        const a = i * ROUND + j;
        const b = i * ROUND + ((j + 1) % ROUND);
        idx.push(a, b, a + ROUND, b, b + ROUND, a + ROUND);
      }
    g.setIndex(idx);
    this.mesh = new Mesh(g, m);
    this.mesh.frustumCulled = false;
  }
  /** From `s` to `e`, the joint pushed out towards `pole`. */
  set(s: Vector3, e: Vector3, pole: Vector3) {
    const { p, t, a, b } = this;
    const d = Math.min(s.distanceTo(e), this.len * 2 - 1e-3);
    const out = Math.sqrt(Math.max(0, this.len ** 2 - (d / 2) ** 2));
    // The joint: off the middle, square to the line between the ends.
    t.subVectors(e, s).normalize();
    b.copy(pole).addScaledVector(t, -pole.dot(t)).normalize();
    const jx = (s.x + e.x) / 2 + b.x * out * 1.55;
    const jy = (s.y + e.y) / 2 + b.y * out * 1.55;
    const jz = (s.z + e.z) / 2 + b.z * out * 1.55;
    a.set(-t.y, t.x, 0.001);
    if (Math.abs(t.z) > 0.9) a.set(1, 0, 0);
    for (let i = 0; i <= ALONG; i++) {
      const k = i / ALONG;
      const u = 1 - k;
      p.set(
        u * u * s.x + 2 * u * k * jx + k * k * e.x,
        u * u * s.y + 2 * u * k * jy + k * k * e.y,
        u * u * s.z + 2 * u * k * jz + k * k * e.z,
      );
      t.set(
        u * (jx - s.x) + k * (e.x - jx),
        u * (jy - s.y) + k * (e.y - jy),
        u * (jz - s.z) + k * (e.z - jz),
      ).normalize();
      a.addScaledVector(t, -a.dot(t)).normalize();
      b.crossVectors(t, a);
      const r = this.r1 + (this.r2 - this.r1) * k;
      for (let j = 0; j < ROUND; j++) {
        const w = (j / ROUND) * Math.PI * 2;
        const c = Math.cos(w);
        const q = Math.sin(w);
        const nx = a.x * c + b.x * q;
        const ny = a.y * c + b.y * q;
        const nz = a.z * c + b.z * q;
        const o = i * ROUND + j;
        this.nor.setXYZ(o, nx, ny, nz);
        this.pos.setXYZ(o, p.x + nx * r, p.y + ny * r, p.z + nz * r);
      }
    }
    this.end.copy(t);
    this.pos.needsUpdate = this.nor.needsUpdate = true;
  }
}

/** Everything that says how he stands: scenes write it, `apply` shows it.
 *  Hands and feet are where they are in the scene, not on the body. */
export type Pose = {
  hip: V3;
  lean: V3; // the body's turn
  head: V3;
  left: V3; // hands (his left is on the right of the picture)
  right: V3;
  leftTurn: V3;
  rightTurn: V3;
  footL: V3;
  footR: V3;
  toes: number; // feet turned up
  knee: V3; // which way the knees go
  elbow: number; // how far out the elbows go
  smile: number; // 0 calm … 1 open
  peer: number; // his left eye large, behind a glass
};

const UP = new Vector3(0, 1, 0);

export function createHieu() {
  const skin = clay("#f8dcc8");
  const hairM = clay("#575960");
  const black = clay("#3a3c42");
  const jacketM = clay("#d9dadc");
  const ribM = clay(STONE);
  const white = clay(PAPER);
  const trousers = clay(FOG);
  const sole = clay(STONE);
  const accent = clay(ORANGE);
  const mouthM = clay("#b5806c");

  const root = new Group();

  // ── head (its origin is the neck) ──
  const head = new Group();
  const face = sculpt(
    melt(
      0.1,
      ball([0, 0.56, 0], [0.56, 0.53, 0.52]),
      ball([0, 0.38, 0.05], [0.46, 0.36, 0.44]),
      limb([0, -0.06, -0.02], [0, 0.2, -0.02], 0.17),
      ball([-0.57, 0.44, -0.02], [0.085, 0.14, 0.09]),
      ball([0.57, 0.44, -0.02], [0.085, 0.14, 0.09]),
      ball([0, 0.4, 0.51], [0.07, 0.06, 0.07]),
    ),
    [-0.72, -0.3, -0.62],
    [0.72, 1.16, 0.68],
    0.045,
  );
  head.add(mesh(face, skin));
  // Hair: a cap cut away round the face, short at the sides, and thick
  // locks swept from a parting on his right up and over to his left.
  const cap = carve(
    0.07,
    ball([0, 0.6, -0.05], [0.605, 0.55, 0.57]),
    ball([0, 0.3, 0.62], [0.52, 0.5, 0.52]),
    block([0, -0.08, 0.1], [1, 0.36, 1], 0.05),
    ball([-0.62, 0.36, 0.12], [0.16, 0.2, 0.2]),
    ball([0.62, 0.36, 0.12], [0.16, 0.2, 0.2]),
  );
  const hair = sculpt(
    melt(
      0.085,
      cap,
      limb([-0.3, 0.9, 0.38], [0.12, 1.06, 0.4], 0.12, 0.15),
      limb([0.02, 1.0, 0.42], [0.42, 0.86, 0.34], 0.15, 0.09),
      limb([-0.26, 1.02, 0.2], [0.24, 1.15, 0.2], 0.13, 0.15),
      limb([0.2, 1.1, 0.2], [0.5, 0.88, 0.14], 0.14, 0.09),
      limb([-0.24, 1.06, -0.04], [0.26, 1.14, -0.08], 0.13, 0.13),
      limb([-0.36, 0.86, 0.36], [-0.47, 0.74, 0.26], 0.09, 0.07),
    ),
    [-0.76, 0.1, -0.76],
    [0.76, 1.4, 0.68],
    0.04,
  );
  head.add(mesh(hair, hairM));

  // Eyes: glossy beads, with a light in them.
  const eyes = new Group();
  const lids: Group[] = [];
  for (const s of [-1, 1]) {
    const eye = new Group();
    eye.position.set(s * 0.205, 0.5, 0.485);
    eye.rotation.y = s * 0.28;
    const bead = mesh(new SphereGeometry(1, 20, 16), black);
    bead.scale.set(0.05, 0.068, 0.03);
    const glint = mesh(
      new SphereGeometry(0.016, 10, 8),
      clay("#ffffff", 0.6),
      [-0.016, 0.026, 0.026],
    );
    eye.add(bead, glint);
    eyes.add(eye);
    lids.push(eye);
  }
  head.add(eyes);
  const brows = new Group();
  for (const s of [-1, 1])
    brows.add(
      mesh(
        rope(
          [
            [s * 0.11, 0.705, 0.495],
            [s * 0.21, 0.725, 0.46],
            [s * 0.31, 0.69, 0.405],
          ],
          0.02,
          false,
          12,
        ),
        hairM,
      ),
    );
  head.add(brows);
  // Glasses: two rounded squares, a bridge and the arms.
  const glasses = new Group();
  const lensM = new MeshStandardMaterial({
    color: "#ffffff",
    transparent: true,
    opacity: 0.14,
  });
  for (const s of [-1, 1]) {
    const pts: V3[] = Array.from({ length: 24 }, (_, i) => {
      const w = (i / 24) * Math.PI * 2;
      const c = Math.cos(w);
      const q = Math.sin(w);
      const e = 0.55;
      return [
        Math.sign(c) * Math.abs(c) ** e * 0.158,
        Math.sign(q) * Math.abs(q) ** e * 0.13,
        0,
      ];
    });
    const rim = new Group();
    rim.position.set(s * 0.205, 0.495, 0.56);
    rim.rotation.y = s * 0.2;
    rim.add(mesh(rope(pts, 0.021, true, 64), black));
    const glass = mesh(new CylinderGeometry(0.15, 0.15, 0.01, 28), lensM);
    glass.rotation.x = Math.PI / 2;
    rim.add(glass);
    glasses.add(rim);
    glasses.add(
      mesh(
        rope(
          [
            [s * 0.358, 0.55, 0.525],
            [s * 0.5, 0.545, 0.35],
            [s * 0.59, 0.52, 0.04],
          ],
          0.019,
          false,
          16,
        ),
        black,
      ),
    );
  }
  glasses.add(
    mesh(
      rope(
        [
          [-0.05, 0.525, 0.59],
          [0, 0.545, 0.6],
          [0.05, 0.525, 0.59],
        ],
        0.019,
        false,
        8,
      ),
      black,
    ),
  );
  head.add(glasses);
  // Mouth: a line that opens into a grin.
  const smile = mesh(
    rope(
      [
        [-0.1, 0.275, 0.462],
        [-0.045, 0.245, 0.485],
        [0.045, 0.245, 0.485],
        [0.1, 0.275, 0.462],
      ],
      0.014,
      false,
      16,
    ),
    mouthM,
  );
  // (flat on top, round below, with the upper teeth showing)
  const grin = new Group();
  grin.position.set(0, 0.3, 0.455);
  grin.rotation.x = 0.2;
  grin.add(
    mesh(
      sculpt(
        carve(
          0.02,
          ball([0, 0, 0], [0.13, 0.12, 0.05]),
          block([0, 0.2, 0], [1, 0.2, 1], 0.01),
        ),
        [-0.17, -0.16, -0.08],
        [0.17, 0.06, 0.08],
        0.014,
      ),
      clay("#8f5648"),
    ),
    mesh(
      sculpt(
        carve(
          0.01,
          ball([0, 0, 0.004], [0.118, 0.11, 0.053]),
          block([0, 0.195, 0], [1, 0.2, 1], 0.01),
          block([0, -0.235, 0], [1, 0.2, 1], 0.01),
        ),
        [-0.17, -0.16, -0.08],
        [0.17, 0.06, 0.08],
        0.012,
      ),
      white,
    ),
  );
  head.add(smile, grin);

  // Headphones, for work and play.
  const phones = new Group();
  phones.add(
    mesh(
      new TorusGeometry(0.68, 0.04, 12, 40, Math.PI),
      white,
      [0, 0.5, -0.04],
    ),
  );
  for (const s of [-1, 1]) {
    const cup = mesh(
      sculpt(
        ball([0, 0, 0], [0.09, 0.19, 0.17]),
        [-0.15, -0.25, -0.25],
        [0.15, 0.25, 0.25],
        0.04,
      ),
      accent,
      [s * 0.665, 0.47, -0.03],
    );
    phones.add(cup);
  }
  head.add(phones);

  // ── body (its origin is the hips) ──
  const body = new Group();
  const jacket = sculpt(
    carve(
      0.04,
      melt(
        0.16,
        ball([0, 0.2, 0], [0.33, 0.26, 0.27]),
        limb([0, 0.1, 0], [0, 0.42, -0.01], 0.27, 0.25),
        limb([-0.23, 0.47, -0.01], [0.23, 0.47, -0.01], 0.145),
      ),
      // open down the front
      limb([0, 0.0, 0.36], [0, 0.68, 0.34], 0.1, 0.19),
      block([0, -0.12, 0], [1, 0.1, 1], 0.02),
    ),
    [-0.48, -0.12, -0.42],
    [0.48, 0.74, 0.42],
    0.036,
  );
  body.add(mesh(jacket, jacketM));
  const tee = sculpt(
    melt(
      0.12,
      limb([0, 0.08, 0.0], [0, 0.42, -0.0], 0.245, 0.215),
      limb([0, 0.45, -0.01], [0, 0.6, -0.02], 0.185, 0.17),
    ),
    [-0.32, -0.22, -0.32],
    [0.32, 0.82, 0.32],
    0.032,
  );
  body.add(mesh(tee, white));
  // Ribbed collar and hem.
  body.add(
    mesh(
      rope(
        [
          [-0.13, 0.5, 0.21],
          [-0.21, 0.6, 0.09],
          [-0.19, 0.65, -0.1],
          [0, 0.67, -0.19],
          [0.19, 0.65, -0.1],
          [0.21, 0.6, 0.09],
          [0.13, 0.5, 0.21],
        ],
        0.052,
      ),
      ribM,
    ),
  );
  const hem = mesh(new TorusGeometry(0.272, 0.05, 12, 40), ribM, [0, 0.0, 0]);
  hem.rotation.x = Math.PI / 2;
  hem.scale.set(1.05, 0.95, 1.2);
  body.add(hem);
  const seat = mesh(
    sculpt(
      ball([0, -0.04, 0], [0.29, 0.19, 0.25]),
      [-0.35, -0.3, -0.3],
      [0.35, 0.2, 0.3],
      0.05,
    ),
    trousers,
  );
  body.add(seat);
  body.add(head);
  head.position.set(0, 0.66, -0.02);

  // ── arms and legs ──
  const arms = [new Tube(jacketM, 0.135, 0.105, 0.37), null!, null!, null!];
  arms[1] = new Tube(jacketM, 0.135, 0.105, 0.37);
  arms[2] = new Tube(trousers, 0.15, 0.115, 0.3);
  arms[3] = new Tube(trousers, 0.15, 0.115, 0.3);
  const handG = sculpt(
    melt(
      0.04,
      ball([0, 0.1, 0], [0.088, 0.11, 0.062]),
      limb([-0.05, 0.16, 0], [-0.052, 0.225, 0.015], 0.031),
      limb([0, 0.17, 0], [0, 0.245, 0.015], 0.032),
      limb([0.05, 0.16, 0], [0.052, 0.225, 0.015], 0.031),
      limb([0.06, 0.07, 0.02], [0.125, 0.13, 0.045], 0.032),
    ),
    [-0.16, -0.08, -0.14],
    [0.2, 0.32, 0.14],
    0.022,
  );
  const shoulders = [0, 1].map(() =>
    mesh(new SphereGeometry(0.137, 20, 16), jacketM),
  );
  const cuffG = new TorusGeometry(0.088, 0.034, 10, 24);
  const hands = [-1, 1].map((s) => {
    const h = new Group();
    const m = mesh(handG, skin, [0, 0.0, 0]);
    m.scale.x = s;
    const cuff = mesh(cuffG, ribM);
    cuff.rotation.x = Math.PI / 2;
    const wrist = mesh(new SphereGeometry(0.1, 16, 12), ribM, [0, -0.03, 0]);
    h.add(m, cuff, wrist);
    return h;
  });
  const shoe = new Group();
  shoe.add(
    mesh(
      sculpt(
        carve(
          0.02,
          melt(
            0.08,
            ball([0, 0.0, 0.1], [0.135, 0.12, 0.2]),
            ball([0, 0.05, -0.04], [0.125, 0.14, 0.14]),
          ),
          block([0, -0.2, 0], [1, 0.14, 1], 0.01),
        ),
        [-0.2, -0.14, -0.24],
        [0.2, 0.24, 0.36],
        0.032,
      ),
      white,
    ),
    mesh(
      sculpt(
        carve(
          0.03,
          melt(
            0.08,
            ball([0, -0.05, 0.1], [0.155, 0.16, 0.225]),
            ball([0, -0.05, -0.04], [0.145, 0.16, 0.165]),
          ),
          block([0, 0.44, 0], [1, 0.5, 1], 0.01),
          block([0, -0.31, 0], [1, 0.2, 1], 0.01),
        ),
        [-0.2, -0.16, -0.26],
        [0.2, 0.02, 0.36],
        0.028,
      ),
      sole,
    ),
  );
  const feet = [shoe, shoe.clone()];

  root.add(body, ...arms.map((a) => a.mesh), ...hands, ...feet, ...shoulders);
  shade(root);
  lensM.depthWrite = false;

  const s = new Vector3();
  const e = new Vector3();
  const pole = new Vector3();
  const q = new Quaternion();
  const q2 = new Quaternion();
  const turn = new Group(); // for its Euler → quaternion

  const apply = (p: Pose, blink: number) => {
    body.position.set(...p.hip);
    body.rotation.set(...p.lean);
    head.rotation.set(...p.head);
    body.updateMatrix();
    lids.forEach((l, i) => {
      l.scale.setScalar(i ? 1 + p.peer * 0.75 : 1);
      l.scale.y *= Math.max(0.08, 1 - blink);
    });
    grin.scale.set(0.8 + 0.2 * p.smile, 0.35 + p.smile * 0.75, 1);
    grin.visible = p.smile > 0.3;
    smile.visible = !grin.visible;
    [p.right, p.left].forEach((to, i) => {
      const side = i ? 1 : -1;
      s.set(side * 0.27, 0.46, 0).applyMatrix4(body.matrix);
      e.set(...to);
      const reach = s.distanceTo(e);
      if (reach > 0.735)
        e.sub(s)
          .multiplyScalar(0.735 / reach)
          .add(s);
      pole.set(side * p.elbow, -1, -0.35);
      arms[i].set(s, e, pole);
      shoulders[i].position.copy(s);
      hands[i].position.copy(e).addScaledVector(arms[i].end, 0.005);
      q.setFromUnitVectors(UP, arms[i].end);
      turn.rotation.set(...(i ? p.leftTurn : p.rightTurn));
      hands[i].quaternion.copy(q).multiply(q2.copy(turn.quaternion));
    });
    [p.footR, p.footL].forEach((to, i) => {
      const side = i ? 1 : -1;
      s.set(side * 0.145, -0.04, 0.02).applyMatrix4(body.matrix);
      feet[i].position.set(to[0], to[1] + 0.115, to[2]);
      feet[i].rotation.set(p.toes, side * 0.16, 0);
      e.set(to[0], to[1] + 0.21, to[2] - 0.03);
      pole.set(...p.knee);
      pole.x *= side;
      arms[2 + i].set(s, e, pole);
    });
  };
  return { root, head, body, phones, hands, eyes, apply };
}
