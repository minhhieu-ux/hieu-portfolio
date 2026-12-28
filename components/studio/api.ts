import type { About } from "@/lib/about";
import { sizesOf } from "@/lib/clips";
import type { ShotEntry } from "@/lib/shots";
import { UPLOAD_MAX, type ImageSlot } from "@/lib/studio/guide";
import type { Entry, Img } from "@/lib/work";

export type Files = Record<string, string>;
export type Item = { id: string; p: Entry };
export type Block = Exclude<Entry["gallery"][number], { img: Img }>;
export type ShotItem = { id: string; s: ShotEntry };
export type Live = { live: string; title: string; src: string };
/** Everything the studio edits. */
export type Doc = { projects: Entry[]; about: About; gallery: ShotEntry[] };
export type Loaded = Doc & {
  base: string;
  local: boolean;
  locked: boolean;
  blocks: Block[];
  lives: Live[];
};
export type Made = {
  img: Img;
  files: Files;
  from: [number, number];
  kb: number;
  og?: string;
  backdrop?: string;
};

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export async function api<T>(path = "", init?: RequestInit): Promise<T> {
  const res = await fetch(`/studio/api${path}`, init).catch(() => {
    throw new ApiError("Không có mạng. Thử lại sau.", 0);
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.error)
    throw new ApiError(
      body.error ??
        (res.status === 413 ? "File quá nặng." : "Máy chủ gặp lỗi, thử lại."),
      res.status,
    );
  return body as T;
}

export const uid = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");

/** An image file's size, the right way up. */
export async function sizeOf(file: File) {
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp)
    throw new Error(
      /hei[cf]/i.test(file.name + file.type)
        ? "Ảnh HEIC của iPhone chưa dùng được ở đây. Hãy xuất ra jpg."
        : "Không đọc được ảnh này. Hãy xuất lại webp, jpg hoặc png.",
    );
  const size = { width: bmp.width, height: bmp.height };
  bmp.close();
  return size;
}

// The original goes as it is, unless it's too heavy to send: then a copy that
// is still larger than anything the site shows.
async function light(file: File): Promise<Blob> {
  if (file.size <= UPLOAD_MAX) return file;
  const bmp = await createImageBitmap(file);
  for (const [most, quality] of [
    [3200, 0.95],
    [2800, 0.9],
    [2400, 0.88],
  ]) {
    const k = Math.min(1, most / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k);
    c.height = Math.round(bmp.height * k);
    const ctx = c.getContext("2d");
    if (!ctx) break;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) =>
      c.toBlob(r, "image/jpeg", quality),
    );
    if (blob && blob.size <= UPLOAD_MAX) return blob;
  }
  throw new Error("Ảnh quá nặng. Hãy xuất lại dưới 4 MB.");
}

export async function uploadImage(
  file: File,
  slot: ImageSlot,
  slug: string,
  focus = { x: 0.5, y: 0.5 },
) {
  const { width, height } = await sizeOf(file);
  const q = new URLSearchParams({
    slot,
    slug,
    x: focus.x.toFixed(4),
    y: focus.y.toFixed(4),
  });
  const made = await api<Made>(`/upload?${q}`, {
    method: "POST",
    body: await light(file),
  });
  return { ...made, from: [width, height] as [number, number] };
}

/** A video's size, read by the browser. */
export const videoSize = (file: File) =>
  new Promise<{ width: number; height: number }>((done, no) => {
    const v = document.createElement("video");
    const url = URL.createObjectURL(file);
    const fail = () => {
      URL.revokeObjectURL(url);
      no(new Error("Không đọc được video. Hãy xuất lại mp4 H.264."));
    };
    v.preload = "metadata";
    v.muted = true;
    v.onloadedmetadata = () => {
      const size = { width: v.videoWidth, height: v.videoHeight };
      if (!size.width) return fail();
      URL.revokeObjectURL(url);
      done(size);
    };
    v.onerror = fail;
    v.src = url;
  });

/** Sends a video's two sizes; `src` is their name, less the size. */
export async function uploadVideo(
  out: { size: number; data: ArrayBuffer }[],
  slot: "video" | "reel" | "clip",
  slug: string,
) {
  const mark = uid();
  const files: Files = {};
  for (const { size, data } of out) {
    const q = new URLSearchParams({ slot, slug, mark, size: String(size) });
    const sent = await api<{ files: Files }>(`/upload?${q}`, {
      method: "POST",
      body: data,
    });
    Object.assign(files, sent.files);
  }
  const dir = { video: "covers", reel: "gallery", clip: "work" }[slot];
  return { src: `/videos/${dir}/${slug}-${mark}`, files };
}

/** Where the studio shows a picture from: the site, or, until it's there, the
 *  upload itself. */
export const showing = (src: string, files: Files, width = 640) => {
  const id = files[`public${src}`];
  if (id) return `/studio/api/file?id=${id}&as=${src.split(".").pop()}`;
  return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75`;
};

/** The same for a video (the small one is enough here). */
export const playing = (src: string, files: Files) => {
  const small = `${src}-${sizesOf(src)[1]}.mp4`;
  const id = files[`public${small}`];
  return id ? `/studio/api/file?id=${id}&as=mp4` : small;
};
