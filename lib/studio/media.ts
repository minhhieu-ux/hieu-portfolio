import { createHash } from "node:crypto";
import sharp from "sharp";
import { sizesOf } from "@/lib/clips";
import { EFFECTS } from "@/lib/settings";
import {
  GUIDES,
  isStill,
  ONLY_WEBP,
  POSTER,
  TALL_KB,
  type ImageSlot,
} from "./guide";
import { FAVICON } from "./store";

// An uploaded picture made ready for the site, by the rules in guide.ts: the
// right way up, cut to its frame, never enlarged, webp at the best quality
// that keeps to its weight. A desktop cover also gives the link preview and
// the blur behind the mockups.
const DIRS: Partial<Record<ImageSlot, string>> = {
  shot: "/images/shots",
  poster: "/images/shots",
  portrait: "/images/about",
  share: "/images/og",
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
  const g =
    slot === "poster" ? POSTER : GUIDES[slot === "still" ? "gallery" : slot];
  const src = sharp(input, { limitInputPixels: 120e6 });
  const meta = await src.metadata().catch(() => null);
  // (a video's still is made by the studio itself, as jpeg)
  if (meta?.format !== "webp" && !(isStill(slot) && meta?.format === "jpeg"))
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
  const jpeg = slot === "share"; // (what messengers read)
  let out: Buffer | null =
    !jpeg &&
    meta.format === "webp" &&
    whole &&
    width === w0 &&
    input.length <= limit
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
      const to = sharp(cut.data, { raw: cut.info });
      out = await (
        jpeg
          ? to.jpeg({ quality, mozjpeg: true })
          : to.webp({ quality, effort: 5, smartSubsample: true })
      ).toBuffer();
      if (out.length <= limit) break;
    }
  }
  const done = out!;
  const dir = `/images/work/${slug}`;
  const name = DIRS[slot]
    ? `${DIRS[slot]}/${slug}`
    : `${dir}/${slot === "gallery" || slot === "still" ? "shot" : `cover-${slot}`}`;
  const img = {
    src: `${name}-${print(done)}.${jpeg ? "jpg" : "webp"}`,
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

/** The site's icon, from an svg or a png: as it is for the tab, on white for
 *  an iPhone's home screen, and as favicon.ico. */
export async function makeIcon(input: Buffer) {
  const limit = GUIDES.icon.kb * 1024;
  const meta = await sharp(input)
    .metadata()
    .catch(() => null);
  const svg = meta?.format === "svg";
  if (!meta || (!svg && meta.format !== "png"))
    throw new Error("Favicon chỉ nhận svg hoặc png.");
  if (svg) {
    if (input.length > limit)
      throw new Error(`File svg nặng quá ${GUIDES.icon.kb} KB.`);
    const code = input.toString("utf8");
    if (
      /<(\w+:)?(script|foreignObject)|\son\w+\s*=|javascript:|<!ENTITY|&#/i.test(
        code,
      )
    )
      throw new Error("File svg có mã chạy được. Hãy xuất lại svg thường.");
  }
  const clear = { r: 0, g: 0, b: 0, alpha: 0 };
  // (an svg is drawn big enough first)
  const side = Math.max(1, Math.min(meta.width, meta.height));
  const at = (size: number) =>
    sharp(input, svg ? { density: Math.min(2400, (72 * 512) / side) } : {})
      .resize(size, size, { fit: "contain", background: clear })
      .png()
      .toBuffer();
  const main = svg ? input : await at(192);
  const inner = await at(132);
  const apple = await sharp({
    create: { width: 180, height: 180, channels: 3, background: "#ffffff" },
  })
    .composite([{ input: inner }])
    .png()
    .toBuffer();
  const sizes = [16, 32, 48];
  const pics = await Promise.all(sizes.map((n) => at(n)));
  // An .ico: a list of where each png in it starts
  const head = Buffer.alloc(6 + 16 * pics.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(pics.length, 4);
  let from = head.length;
  pics.forEach((p, i) => {
    const o = 6 + 16 * i;
    head.writeUInt8(sizes[i], o);
    head.writeUInt8(sizes[i], o + 1);
    head.writeUInt16LE(1, o + 4);
    head.writeUInt16LE(32, o + 6);
    head.writeUInt32LE(p.length, o + 8);
    head.writeUInt32LE(from, o + 12);
    from += p.length;
  });
  const icon = {
    main: `/images/site/icon-${print(main)}.${svg ? "svg" : "png"}`,
    apple: `/images/site/apple-${print(apple)}.png`,
  };
  const files: [string, Buffer][] = [
    [`public${icon.main}`, main],
    [`public${icon.apple}`, apple],
    [FAVICON, Buffer.concat([head, ...pics])],
  ];
  return { icon, files };
}

/** The music, or one of the effects: mp3 or m4a, by its first bytes. */
export function takeAudio(input: Buffer, name: string) {
  if (name !== "music" && !(EFFECTS as string[]).includes(name))
    throw new Error("Sai loại âm thanh.");
  const mp3 =
    input.subarray(0, 3).toString("latin1") === "ID3" ||
    (input[0] === 0xff && (input[1] & 0xe6) === 0xe2); // (MPEG, layer III)
  const m4a = input.subarray(4, 8).toString("latin1") === "ftyp";
  if (!mp3 && !m4a) throw new Error("Âm thanh chỉ nhận mp3 hoặc m4a.");
  return `/audio/${name}-${print(input)}.${mp3 ? "mp3" : "m4a"}`;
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
