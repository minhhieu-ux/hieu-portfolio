import { createHash } from "node:crypto";
import sharp from "sharp";
import { sizesOf } from "@/lib/clips";
import { GUIDES, ONLY_WEBP, POSTER, TALL_KB, type ImageSlot } from "./guide";

// An uploaded picture made ready for the site, by the rules in guide.ts: the
// right way up, cut to its frame, never enlarged, webp at the best quality
// that keeps to its weight. A desktop cover also gives the link preview and
// the blur behind the mockups.
const DIRS: Partial<Record<ImageSlot, string>> = {
  shot: "/images/shots",
  poster: "/images/shots",
  portrait: "/images/about",
};
const print = (b: Buffer) =>
  createHash("sha256").update(b).digest("hex").slice(0, 10);
const GOOD = [86, 82, 78, 74, 70, 65];

export async function makeImage(
  input: Buffer,
  slot: ImageSlot,
  slug: string,
  focus: { x: number; y: number }, // which part to keep, 0–1
) {
  const g = slot === "poster" ? POSTER : GUIDES[slot];
  const src = sharp(input, { limitInputPixels: 120e6 });
  const meta = await src.metadata().catch(() => null);
  // (a video's still is made by the studio itself, as jpeg)
  if (
    meta?.format !== "webp" &&
    !(slot === "poster" && meta?.format === "jpeg")
  )
    throw new Error(ONLY_WEBP);
  const turned = (meta.orientation ?? 1) > 4;
  const w0 = turned ? meta.height : meta.width;
  const h0 = turned ? meta.width : meta.height;

  let box = { left: 0, top: 0, width: w0, height: h0 };
  if (g.height) {
    const r = g.width / g.height;
    const width = Math.min(w0, Math.round(h0 * r));
    const height = Math.min(h0, Math.round(w0 / r));
    box = {
      left: Math.round((w0 - width) * focus.x),
      top: Math.round((h0 - height) * focus.y),
      width,
      height,
    };
  }
  const width = Math.min(g.width, box.width);
  const height = g.height
    ? Math.round((width * g.height) / g.width)
    : Math.round((width * box.height) / box.width);
  const limit = (!g.height && height > width ? TALL_KB : g.kb) * 1024;

  // Already right: kept byte for byte, not squeezed a second time
  const whole = box.width === w0 && box.height === h0;
  let out: Buffer | null =
    meta.format === "webp" && whole && width === w0 && input.length <= limit
      ? input
      : null;
  if (!out) {
    const cut = await src
      .rotate()
      .extract(box)
      .resize(width, height, { fit: "fill" })
      .flatten({ background: "#ffffff" })
      .toColourspace("srgb")
      .raw()
      .toBuffer({ resolveWithObject: true });
    for (const quality of GOOD) {
      out = await sharp(cut.data, { raw: cut.info })
        .webp({ quality, effort: 5, smartSubsample: true })
        .toBuffer();
      if (out.length <= limit) break;
    }
  }
  const done = out!;
  const dir = `/images/work/${slug}`;
  const name = DIRS[slot]
    ? `${DIRS[slot]}/${slug}`
    : `${dir}/${slot === "gallery" ? "shot" : `cover-${slot}`}`;
  const img = {
    src: `${name}-${print(done)}.webp`,
    width,
    height,
  };
  const files: [string, Buffer][] = [[`public${img.src}`, done]];
  let extra = {};
  if (slot === "desktop") {
    const [blur, og] = await Promise.all([
      sharp(done).resize(560).blur(34).webp({ quality: 70 }).toBuffer(),
      sharp(done)
        .resize(1200, 900)
        .extract({
          left: 0,
          top: Math.round(270 * focus.y),
          width: 1200,
          height: 630,
        })
        .jpeg({ quality: 82, mozjpeg: true })
        .toBuffer(),
    ]);
    extra = {
      backdrop: `${dir}/blur-${print(blur)}.webp`,
      og: `/images/og/${slug}-${print(og)}.jpg`,
    };
    files.push(
      [`public${dir}/blur-${print(blur)}.webp`, blur],
      [`public/images/og/${slug}-${print(og)}.jpg`, og],
    );
  }
  return {
    img,
    ...extra,
    files,
    from: [w0, h0],
    kb: Math.round(done.length / 1024),
  };
}

/** One of a video's two sizes, made in the browser. */
export function takeVideo(
  input: Buffer,
  dir: "covers" | "gallery" | "work",
  slug: string,
  mark: string,
  size: string,
) {
  if (input.subarray(4, 8).toString("latin1") !== "ftyp")
    throw new Error("File video không đúng định dạng mp4.");
  if (
    !/^[0-9a-f]{10}$/.test(mark) ||
    !sizesOf(`/videos/${dir}/`).includes(+size)
  )
    throw new Error("Sai thông tin video.");
  return `public/videos/${dir}/${slug}-${mark}-${size}.mp4`;
}
