import {
  BufferAttribute,
  BufferGeometry,
  Group,
  type Material,
  Mesh,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import { FOG, PAPER, STONE, clay, mesh, shade, type V3 } from "./clay";
import { createHead } from "./head";
import { ball, block, carve, limb, melt, rope, sculpt } from "./sculpt";

// Hiếu as a clay figure: his own head (head.ts) on a small body, a
// bomber over a tee, trainers.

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
  stand: V3; // where he is on the floor and which way he faces: x, z, turn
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
  grip: number; // his left hand open, or (over a half) round a handle
  tip: number; // the mug in that hand tipped towards him, rad
  shut: number; // eyes: 0 open … 1 closed
};

export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** One pose on its way to another. */
export function between(a: Pose, b: Pose, k: number): Pose {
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

const UP = new Vector3(0, 1, 0);
// The headphones turn about the line between their cups; round his neck they
// lie on his shoulders, the band behind, a little closer.
const EARS = new Vector3(0, 0.465, -0.05); // on the head
const NECK = new Vector3(0, 0.55, 0.2); // on the body
const NECK_TURN = -1.32;
const NECK_SIZE = 0.68;
const CUP = 0.68; // from the middle to a hand on a cup
const FIST = 0.1; // from the wrist to the middle of what it holds
export const GRIP_TURN = -0.4; // the way the held mug is turned

export function createHieu() {
  const skin = clay("#ffece1", 0.1);
  const jacketM = clay("#d9dadc");
  const ribM = clay(STONE);
  const white = clay(PAPER);
  const trousers = clay(FOG);
  const sole = clay(STONE);

  const root = new Group();

  const { head, phones, gaze, express } = createHead(skin);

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
  head.position.set(0, 0.72, -0.02);
  head.scale.set(0.96, 1, 0.98); // (rather long than round)
  const s = new Vector3();
  const worn = new Group();
  phones.position.copy(EARS).negate();
  worn.add(phones);
  body.add(worn);
  let size = 1; // how far they've popped in
  let neck = 0; // 0 on his ears … 1 round his neck
  let hold = [0, 0]; // his right and left hand on them, 0 … 1
  const flat = new Quaternion();
  const swing = new Quaternion();
  const X = new Vector3(1, 0, 0);
  const wear = () => {
    worn.visible = size > 0.02;
    // Off the ears and back over the head first, then down.
    const ease = (a: number, b: number) => {
      const k = Math.max(0, Math.min(1, (neck - a) / (b - a)));
      return k * k * (3 - 2 * k);
    };
    const back = ease(0, 0.7);
    const down = ease(0.3, 1);
    const wide = 1 + 0.14 * Math.sin(Math.PI * Math.min(1, neck * 1.25));
    worn.position
      .copy(EARS)
      .multiply(head.scale)
      .applyQuaternion(head.quaternion)
      .add(head.position)
      .lerp(NECK, down);
    worn.quaternion
      .copy(head.quaternion)
      .slerp(flat, down)
      .multiply(swing.setFromAxisAngle(X, NECK_TURN * back));
    worn.scale
      .copy(head.scale)
      .multiplyScalar(size * mix(1, NECK_SIZE, down))
      .multiply(s.set(wide, 1, 1));
  };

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
  // His left hand round the handle of a mug: knuckles to the front, the thumb
  // on top. Its axes are the mug's, its origin the middle of the handle's bar.
  const fist = mesh(
    sculpt(
      melt(
        0.022,
        ball([0.045, -0.005, -0.045], [0.062, 0.078, 0.07]),
        ...[-1, 0, 1].flatMap((i) => [
          limb([0.062, i * 0.043, -0.01], [0.03, i * 0.043, 0.038], 0.026),
          limb(
            [0.03, i * 0.043, 0.038],
            [-0.022, i * 0.04, 0.03],
            0.026,
            0.023,
          ),
        ]),
        limb([0.05, 0.05, -0.05], [-0.012, 0.082, 0.004], 0.032, 0.025),
      ),
      [-0.09, -0.12, -0.15],
      [0.14, 0.14, 0.1],
      0.014,
    ),
    skin,
    [0, FIST, 0],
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
    if (s > 0) h.add(fist);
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

  const e = new Vector3();
  const pole = new Vector3();
  const q = new Quaternion();
  const q2 = new Quaternion();
  const turn = new Group(); // for its Euler → quaternion

  const held = new Vector3(); // where his left fist is
  const cups = [new Vector3(), new Vector3()]; // …and his headphones' cups
  const apply = (p: Pose, blink: number) => {
    root.position.set(p.stand[0], 0, p.stand[1]);
    root.rotation.y = p.stand[2];
    body.position.set(...p.hip);
    body.rotation.set(...p.lean);
    head.rotation.set(...p.head);
    body.updateMatrix();
    wear();
    express(Math.max(blink, p.shut), p.smile, p.peer, p.shut);
    worn.updateMatrix();
    [p.right, p.left].forEach((to, i) => {
      const side = i ? 1 : -1;
      e.set(...to);
      const on = hold[i];
      cups[i]
        .set(side * CUP, 0, 0)
        .applyMatrix4(worn.matrix)
        .applyMatrix4(body.matrix);
      if (on) e.lerp(cups[i], on);
      s.set(side * 0.27, 0.46, 0).applyMatrix4(body.matrix);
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
      const [rx, ry, rz] = i ? p.leftTurn : p.rightTurn;
      turn.rotation.set(
        mix(rx, 0, on),
        mix(ry, (-side * Math.PI) / 2, on),
        mix(rz, -side * 0.25, on),
      );
      hands[i].quaternion.copy(q).multiply(q2.copy(turn.quaternion));
      if (i) {
        fist.visible = p.grip > 0.5;
        held
          .set(0, FIST, 0)
          .applyQuaternion(hands[i].quaternion)
          .add(hands[i].position);
        hands[i].children[0].visible = !fist.visible;
        // (it stays level, however the arm comes to it, unless he drinks)
        turn.rotation.set(p.tip, GRIP_TURN, 0);
        fist.quaternion
          .copy(hands[i].quaternion)
          .invert()
          .multiply(turn.quaternion);
      }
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
  return {
    root,
    head,
    body,
    /** The headphones: how far they've popped in, 0 on his ears … 1 round his
     *  neck, and how far his right and left hand are on them. Shown by the
     *  next `apply`. */
    phones(popped: number, down: number, right = 0, left = 0) {
      size = Math.max(popped, 0);
      neck = down;
      hold = [right, left];
    },
    hands,
    held,
    cups,
    gaze,
    apply,
  };
}
