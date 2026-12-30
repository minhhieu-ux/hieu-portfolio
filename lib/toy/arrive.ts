import type { V3 } from "./clay";
import { between, mix, type Pose } from "./hieu";

// On the first load, while the covers are on their way: he walks in from
// the edge of the card, pulls the stool out from under the desk, sits down on
// it, shuffles up and opens the laptop. All in the Work scene's own axes: the
// desk is before him, its near edge at z 0.22.

const { abs, sin, cos, atan2, hypot, PI, max, min } = Math;
const clamp = (x: number) => max(0, min(1, x));
const soft = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
type P = [number, number]; // x, z on the floor

// When each part ends, s.
const WALK = 1.65;
const BEND = 1.9;
const PULL = 2.45;
const ROUND = 3.0;
const SIT = 3.35;
const UP = 3.8;
export const ARRIVED = 4.1;

const IN: P = [2.35, -1.3]; // off the card
const BESIDE: P = [0.62, -0.3]; // by the stool, clear of the desk
const BACK: P = [0.6, -0.62]; // …having pulled it out
const FRONT: P = [0, -0.06]; // before it, his back to it

/** s he walks before that, where the picture shows more than `half` to the
 *  side of him: he always comes from outside it. */
export const leadIn = (half: number) =>
  max(0, half + 0.55 - 2.68) /
  ((1.5 * hypot(IN[0] - BESIDE[0], IN[1] - BESIDE[1])) / WALK);

const TUCKED = 0.3; // the stool, under the desk
const OUT = -0.56; // …pulled out
const HOME = -0.14; // …as he works
const EDGE = 0.32; // from its middle to its edge

const line = (a: P, b: P, k: number): P => [
  mix(a[0], b[0], k),
  mix(a[1], b[1], k),
];
const facing = (a: P, b: P) => atan2(b[0] - a[0], b[1] - a[1]);

/** On his feet, `s` along his way: the foot on the floor stays where it is. */
const LONG = 0.86; // two steps
const gait = (at: P, turn: number, s: number, big: number, rest: Pose) => {
  const foot = (o: number, x: number): V3 => {
    const p = (((s / LONG + o) % 1) + 1) % 1;
    const reach = (LONG / 4) * big;
    return p < 0.5
      ? [x, 0, reach * (1 - 4 * p)]
      : [x, sin((p - 0.5) * 2 * PI) * 0.13 * big, reach * (4 * (p - 0.5) - 1)];
  };
  const w = (s / LONG) * PI * 2;
  const swing = cos(w) * 0.24 * big;
  return {
    ...rest,
    stand: [at[0], at[1], turn],
    hip: [0, 0.615 + cos(w * 2) * -0.018 * big, 0],
    lean: [0.07 * big, swing * 0.35, sin(w) * 0.03 * big],
    head: [0, 0, sin(w) * -0.03 * big],
    left: [0.37, 0.5 + abs(swing) * 0.25, 0.04 - swing],
    right: [-0.37, 0.5 + abs(swing) * 0.25, 0.04 + swing],
    footL: foot(0, 0.15),
    footR: foot(0.5, -0.15),
    elbow: 0.35,
  } as Pose;
};

/** Bent over to the stool, both hands on its edge. */
const hold = (at: P, stool: number, s: number, rest: Pose): Pose => {
  const turn = facing(at, [0, stool]);
  const far = hypot(at[0], stool - at[1]) - EDGE;
  return {
    ...gait(at, turn, s, 0.55, rest),
    hip: [0, 0.57, -0.1],
    lean: [0.42, 0, 0],
    head: [-0.2, 0, 0],
    left: [0.13, 0.52, far],
    right: [-0.13, 0.52, far],
    elbow: 0.9,
  };
};

/** t s in: how he is, where the stool is, how far the laptop's open. `work`
 *  is how he sits there afterwards. (Before 0: still on his way to the edge.) */
export function arrival(t: number, rest: Pose, work: Pose) {
  const stool =
    t < PULL
      ? mix(TUCKED, OUT, soft((t - BEND) / (PULL - BEND)))
      : mix(OUT, HOME, soft((t - SIT) / (UP - SIT)));
  const open = soft((t - UP + 0.25) / 0.5);

  const walk = () => {
    // (at an even pace, slowing down as he gets there)
    const u = min(1, t / WALK);
    const k = u < 0 ? 1.5 * u : 1 - (1 - u) ** 1.5;
    const slow = min(1, (1 - u) * 5);
    const at = line(IN, BESIDE, k);
    const s = k * hypot(IN[0] - BESIDE[0], IN[1] - BESIDE[1]);
    const p = gait(at, facing(IN, BESIDE), s, slow, rest);
    // (a look at you on the way)
    p.head = [p.head[0], 0.55 * soft(t / 0.5) * (1 - soft((t - 1) / 0.6)), 0];
    return p;
  };
  const pull = () => {
    const k = soft((t - BEND) / (PULL - BEND));
    return hold(line(BESIDE, BACK, k), stool, -k * 0.47, rest);
  };
  const round = () => {
    const k = soft((t - PULL) / (ROUND - PULL));
    // Round the stool's corner, turning to the desk.
    const via: P = [0.5, -0.02];
    const at = line(line(BACK, via, k), line(via, FRONT, k), k);
    const from = facing(BACK, [0, OUT]);
    const p = gait(at, mix(from, 0, k), k * 0.86, 1 - k * k, rest);
    p.right[1] += 0.3 * sin(k * PI); // (over the stool, not through it)
    return p;
  };
  const seated = (): Pose => ({
    ...work,
    stand: [0, stool - HOME, 0],
    lean: [0.05, 0, 0],
    left: [0.27, 1.0, 0.36],
    right: [-0.27, 1.0, 0.36],
  });

  let pose: Pose;
  if (t < BEND) {
    pose = walk();
    if (t > WALK)
      pose = between(
        pose,
        hold(BESIDE, TUCKED, 0, rest),
        soft((t - WALK) / (BEND - WALK)),
      );
  } else if (t < ROUND) {
    pose = pull();
    // (straightens up as he sets off)
    if (t > PULL) pose = between(pose, round(), soft((t - PULL) / 0.25));
  } else {
    pose = between(round(), seated(), soft((t - ROUND) / (SIT - ROUND)));
    if (t > UP - 0.2)
      pose = between(pose, work, soft((t - UP + 0.2) / (ARRIVED - UP + 0.2)));
  }
  return { pose, stool: stool - HOME, open };
}
