import {
  type BufferGeometry,
  Group,
  type Material,
  Mesh,
  MeshStandardMaterial,
} from "three";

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
