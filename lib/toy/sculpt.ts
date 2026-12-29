import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  TubeGeometry,
  Vector3,
} from "three";

// Clay, in code: a shape is a distance function (how far a point is from its
// surface), shapes melt into each other with `melt`, and `sculpt` turns the
// result into a smooth mesh (surface nets). No model files to download.

export type Sdf = (x: number, y: number, z: number) => number;
type V3 = [number, number, number];

// (asked a few hundred thousand times over: Math.hypot is far slower)
const long = (a: number, b: number, c: number) =>
  Math.sqrt(a * a + b * b + c * c);

export const ball = (c: V3, r: V3 | number): Sdf => {
  const [a, b, d] = typeof r === "number" ? [r, r, r] : r;
  return (x, y, z) => {
    const px = x - c[0];
    const py = y - c[1];
    const pz = z - c[2];
    const k0 = long(px / a, py / b, pz / d);
    const k1 = long(px / (a * a), py / (b * b), pz / (d * d));
    return k1 < 1e-9 ? -Math.min(a, b, d) : (k0 * (k0 - 1)) / k1;
  };
};

/** A limb from a to b, its radius going from r1 to r2. */
export const limb =
  (a: V3, b: V3, r1: number, r2 = r1): Sdf =>
  (x, y, z) => {
    const bx = b[0] - a[0];
    const by = b[1] - a[1];
    const bz = b[2] - a[2];
    const px = x - a[0];
    const py = y - a[1];
    const pz = z - a[2];
    const h = Math.max(
      0,
      Math.min(
        1,
        (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1),
      ),
    );
    return long(px - bx * h, py - by * h, pz - bz * h) - (r1 + (r2 - r1) * h);
  };

export const block =
  (c: V3, half: V3, r: number): Sdf =>
  (x, y, z) => {
    const qx = Math.abs(x - c[0]) - half[0] + r;
    const qy = Math.abs(y - c[1]) - half[1] + r;
    const qz = Math.abs(z - c[2]) - half[2] + r;
    return (
      long(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) +
      Math.min(Math.max(qx, qy, qz), 0) -
      r
    );
  };

const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

/** Shapes pressed together; k: how far they melt into each other. */
export const melt =
  (k: number, ...s: Sdf[]): Sdf =>
  (x, y, z) => {
    let d = 1e3;
    for (const f of s) d = smin(d, f(x, y, z), k);
    return d;
  };

/** `a` with `b` scooped out of it. */
export const carve =
  (k: number, a: Sdf, ...b: Sdf[]): Sdf =>
  (x, y, z) => {
    let d = a(x, y, z);
    for (const f of b) d = -smin(-d, f(x, y, z), k);
    return d;
  };

export function sculpt(f: Sdf, min: V3, max: V3, step: number) {
  const n = [0, 1, 2].map((i) => Math.ceil((max[i] - min[i]) / step) + 1);
  const [nx, ny, nz] = n;
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const v = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++)
        v[at(i, j, k)] = f(
          min[0] + i * step,
          min[1] + j * step,
          min[2] + k * step,
        );
  const id = new Int32Array(nx * ny * nz).fill(-1);
  const pos: number[] = [];
  const nor: number[] = [];
  const e = step * 0.5;
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let c = 0;
        let sx = 0;
        let sy = 0;
        let sz = 0;
        const edge = (
          a: number,
          b: number,
          x: number,
          y: number,
          z: number,
          axis: number,
        ) => {
          const va = v[a];
          const vb = v[b];
          if (va < 0 === vb < 0) return;
          const t = va / (va - vb);
          sx += x + (axis === 0 ? t : 0);
          sy += y + (axis === 1 ? t : 0);
          sz += z + (axis === 2 ? t : 0);
          c++;
        };
        for (let p = 0; p < 2; p++)
          for (let q = 0; q < 2; q++) {
            edge(at(i, j + p, k + q), at(i + 1, j + p, k + q), 0, p, q, 0);
            edge(at(i + p, j, k + q), at(i + p, j + 1, k + q), p, 0, q, 1);
            edge(at(i + p, j + q, k), at(i + p, j + q, k + 1), p, q, 0, 2);
          }
        if (!c) continue;
        let x = min[0] + (i + sx / c) * step;
        let y = min[1] + (j + sy / c) * step;
        let z = min[2] + (k + sz / c) * step;
        let gx = 0;
        let gy = 0;
        let gz = 0;
        // Pull it on to the real surface, along the slope there.
        for (let r = 0; r < 2; r++) {
          gx = f(x + e, y, z) - f(x - e, y, z);
          gy = f(x, y + e, z) - f(x, y - e, z);
          gz = f(x, y, z + e) - f(x, y, z - e);
          const l = long(gx, gy, gz) || 1;
          gx /= l;
          gy /= l;
          gz /= l;
          if (r) break;
          const d = Math.max(-step, Math.min(step, f(x, y, z)));
          x -= gx * d;
          y -= gy * d;
          z -= gz * d;
        }
        id[at(i, j, k)] = pos.length / 3;
        pos.push(x, y, z);
        nor.push(gx, gy, gz);
      }
  const idx: number[] = [];
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) idx.push(a, c, b, a, d, c);
    else idx.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const o = v[at(i, j, k)] < 0;
        if (o !== v[at(i + 1, j, k)] < 0)
          quad(
            id[at(i, j - 1, k - 1)],
            id[at(i, j, k - 1)],
            id[at(i, j, k)],
            id[at(i, j - 1, k)],
            !o,
          );
        if (o !== v[at(i, j + 1, k)] < 0)
          quad(
            id[at(i - 1, j, k - 1)],
            id[at(i - 1, j, k)],
            id[at(i, j, k)],
            id[at(i, j, k - 1)],
            !o,
          );
        if (o !== v[at(i, j, k + 1)] < 0)
          quad(
            id[at(i - 1, j - 1, k)],
            id[at(i, j - 1, k)],
            id[at(i, j, k)],
            id[at(i - 1, j, k)],
            !o,
          );
      }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  g.setIndex(idx);
  return g;
}

/** A rolled string of clay through these points. */
export const rope = (pts: V3[], r: number, closed = false, seg = 48) =>
  new TubeGeometry(
    new CatmullRomCurve3(
      pts.map((p) => new Vector3(...p)),
      closed,
      "centripetal",
    ),
    seg,
    r,
    10,
    closed,
  );
