"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";

// About's portrait, stirred like water by the ray of light that crosses it
// (`sheen-loop`, globals.css): ripples set off with the ray, trail behind it
// and die away. Laid over the picture, in its frame: a small WebGL canvas
// that shows, and draws, only while there's a ripple; the rest of the time
// (or without WebGL, or with reduced motion, when no ray comes) there's just
// the picture.
const HEIGHT = 0.022; // how far the picture is pushed, in widths
const CALMING = 1.5; // s: from here the ripples die away
const CALMED = 2.8; // s: all still

const VERTEX = `
attribute vec2 at;
varying vec2 uv;
void main() {
  uv = vec2(at.x + 1., 1. - at.y) / 2.;
  gl_Position = vec4(at, 0., 1.);
}`;

const FRAGMENT = `
precision highp float;
varying vec2 uv;
uniform sampler2D picture;
uniform vec2 crop;   // the part of the picture the frame shows
uniform float tall;  // the frame's height, in widths
uniform float ray;   // how far the ray is from the middle, in widths
uniform float time;
uniform float force;
void main() {
  // The ray leans 110deg, as its gradient does.
  vec2 way = vec2(.94, .342);
  vec2 side = vec2(-.342, .94);
  vec2 p = (uv - .5) * vec2(1., tall);
  float ahead = dot(p - vec2(ray, 0.), way);
  float along = dot(p, side);
  // Nothing ahead of it, the most just behind, less and less after.
  float stir = force * smoothstep(.14, -.1, ahead) * exp(min(ahead, 0.) * .9);
  // Still at the frame's edge: nothing is pulled in from outside.
  vec2 edge = smoothstep(0., .1, uv) * smoothstep(0., .1, 1. - uv);
  stir *= edge.x * edge.y;
  float a = ahead * 17. + sin(along * 7. + time * 1.7) * .9 + time * 5.;
  float b = along * 13. - time * 3.6 + ahead * 5.;
  vec2 push = way * sin(a) + side * sin(b) * .6;
  vec2 to = uv + push * stir * ${HEIGHT} / vec2(1., tall);
  vec3 color = texture2D(picture, (to - .5) * crop + .5).rgb;
  // The light on the slopes.
  color += cos(a) * stir * .035;
  gl_FragColor = vec4(color, 1.);
}`;

function setUp(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { antialias: false });
  const program = gl?.createProgram();
  if (!gl || !program) return null;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]), // one triangle over it all
    gl.STATIC_DRAW,
  );
  const at = gl.getAttribLocation(program, "at");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [key, value] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, key, value);
  const place = (name: string) => gl.getUniformLocation(program, name);
  return {
    gl,
    drawn: "", // the picture in the texture
    crop: place("crop"),
    tall: place("tall"),
    ray: place("ray"),
    time: place("time"),
    force: place("force"),
  };
}

/** Goes right after the picture, in the frame the ray crosses. */
export function Water() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const frame = canvas?.closest<HTMLElement>(".sheen-loop");
    const img = canvas?.parentElement?.querySelector("img");
    if (!canvas || !frame || !img) return;
    let water: ReturnType<typeof setUp> | undefined;
    let began = 0;

    const still = () => {
      gsap.ticker.remove(draw);
      canvas.style.visibility = "hidden";
    };
    const draw = () => {
      if (!water) return;
      const { gl } = water;
      const t = gsap.ticker.time - began;
      if (t > CALMED || gl.isContextLost()) return still();
      // Where the ray is, from the ray itself.
      const { transform } = getComputedStyle(frame, "::after");
      const x = transform === "none" ? 0 : new DOMMatrix(transform).m41;
      gl.uniform1f(water.ray, x / frame.offsetWidth);
      gl.uniform1f(water.time, t);
      const left = gsap.utils.clamp(0, 1, (CALMED - t) / (CALMED - CALMING));
      gl.uniform1f(water.force, left * left * (3 - 2 * left));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.style.visibility = "visible";
    };

    const onRay = (e: AnimationEvent) => {
      if (e.animationName !== "sheen-loop" || !img.naturalWidth) return;
      const f = frame.getBoundingClientRect();
      if (f.bottom < 0 || f.top > window.innerHeight) return;
      // Not while the picture is still sliding into its frame.
      const i = img.getBoundingClientRect();
      if (Math.abs(i.top - f.top) > 1 || Math.abs(i.width - f.width) > 1)
        return;
      water ??= setUp(canvas);
      if (!water || water.gl.isContextLost()) return;
      const { gl } = water;
      const [w, h] = [frame.offsetWidth, frame.offsetHeight];
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      if (water.drawn !== img.currentSrc) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
        water.drawn = img.currentSrc;
      }
      // (object-cover)
      const wide = img.naturalWidth / img.naturalHeight / (w / h);
      gl.uniform2f(water.crop, Math.min(1, 1 / wide), Math.min(1, wide));
      gl.uniform1f(water.tall, h / w);
      began = gsap.ticker.time;
      gsap.ticker.add(draw);
    };
    frame.addEventListener("animationstart", onRay);
    frame.addEventListener("animationiteration", onRay);
    return () => {
      still();
      frame.removeEventListener("animationstart", onRay);
      frame.removeEventListener("animationiteration", onRay);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none invisible absolute inset-0 size-full"
    />
  );
}
