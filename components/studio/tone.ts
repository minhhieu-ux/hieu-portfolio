"use client";

import { useEffect, useState } from "react";

// How dark a cover is and its main colour, read off a small copy: for the
// order (dark and light in turn) and a new project's square in the minimap.
export type Tone = { light: number; tint: string; rgb: number[] };

export async function toneOf(url: string): Promise<Tone | null> {
  const img = new Image();
  img.src = url;
  try {
    await img.decode();
  } catch {
    return null;
  }
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 24;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, 32, 24);
  const px = ctx.getImageData(0, 0, 32, 24).data;
  const mean = [0, 0, 0];
  const main = [0, 0, 0];
  let weight = 0;
  for (let i = 0; i < px.length; i += 4) {
    const rgb = [px[i], px[i + 1], px[i + 2]];
    // The livelier a pixel, the more it says about the cover's colour
    const w = 4 + Math.max(...rgb) - Math.min(...rgb);
    weight += w;
    rgb.forEach((v, k) => {
      mean[k] += v;
      main[k] += v * w;
    });
  }
  const rgb = mean.map((v) => v / (32 * 24));
  return {
    light: (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255,
    tint: `#${main
      .map((v) =>
        Math.round(v / weight)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")}`,
    rgb,
  };
}

const seen = new Map<string, Tone | null>();
export function useTones(urls: string[]) {
  const [tones, setTones] = useState<Record<string, Tone | null>>({});
  const all = urls.join("\n");
  useEffect(() => {
    let on = true;
    Promise.all(
      all.split("\n").map(async (u) => {
        if (u && !seen.has(u)) seen.set(u, await toneOf(u));
        return [u, seen.get(u) ?? null] as const;
      }),
    ).then((t) => on && setTones(Object.fromEntries(t)));
    return () => void (on = false);
  }, [all]);
  return tones;
}

/** What's wrong with a place in the order, if anything. */
export function clash(tones: (Tone | null)[], i: number) {
  const [a, b, c] = [tones[i - 1], tones[i], tones[i + 1]];
  if (!b) return null;
  if (a && Math.hypot(...a.rgb.map((v, k) => v - b.rgb[k])) < 28)
    return "Gần cùng màu với dự án ngay trên";
  const dark = (t: Tone) => t.light < 0.35;
  const pale = (t: Tone) => t.light > 0.65;
  if (a && c && [a, b, c].every(dark)) return "Ba cover đậm liền nhau";
  if (a && c && [a, b, c].every(pale)) return "Ba cover nhạt liền nhau";
  return null;
}
