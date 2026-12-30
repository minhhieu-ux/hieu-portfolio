import type { About } from "@/lib/about";
import { sizesOf } from "@/lib/clips";
import type { Effect, Settings } from "@/lib/settings";
import type { ShotEntry } from "@/lib/shots";
import {
  isStill,
  ONLY_WEBP,
  UPLOAD_MAX,
  type ImageSlot,
} from "@/lib/studio/guide";
import type { Entry, Img } from "@/lib/work";

export type Files = Record<string, string>;
export type Item = { id: string; p: Entry };
export type Block = Exclude<Entry["gallery"][number], { img: Img }>;
export type ShotItem = { id: string; s: ShotEntry };
export type Live = { live: string; title: string; src: string };
/** Everything the studio edits. */
export type Doc = {
  projects: Entry[];
  about: About;
  gallery: ShotEntry[];
  settings: Settings;
};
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
  // (a lost session, met by whatever part: the studio asks to sign in again)
  if (body.error === "login") window.dispatchEvent(new Event("studio-login"));
  if (!res.ok || body.error)
    throw new ApiError(
      body.error ??
        (res.status === 413 ? "File quá nặng." : "Máy chủ gặp lỗi, thử lại."),
      res.status,
    );
  return body as T;
}

// Uploads under way, whichever part of the studio started them: nothing goes
// live till they're in.
let going = 0;
const told = new Set<() => void>();
export async function track(work: Promise<unknown>) {
  const say = (by: number) => {
    going += by;
    told.forEach((f) => f());
  };
  say(1);
  await work.finally(() => say(-1));
}
export const underWay = () => going;
export const onWork = (f: () => void) => {
  told.add(f);
  return () => void told.delete(f);
};

export const uid = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");

async function measure(file: File) {
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) throw new Error("Không đọc được ảnh này. Hãy xuất lại webp.");
  const size = { width: bmp.width, height: bmp.height };
  bmp.close();
  return size;
}

/** A chosen picture's size; only webp goes any further. */
export async function sizeOf(file: File) {
  if (file.type !== "image/webp") throw new Error(ONLY_WEBP);
  return measure(file);
}

export async function uploadImage(
  file: File,
  slot: ImageSlot,
  slug: string,
  focus = { x: 0.5, y: 0.5 },
) {
  const { width, height } = await (isStill(slot) ? measure : sizeOf)(file);
  if (file.size > UPLOAD_MAX)
    throw new Error("Ảnh quá nặng. Hãy xuất lại dưới 4 MB.");
  const q = new URLSearchParams({
    slot,
    slug,
    x: focus.x.toFixed(4),
    y: focus.y.toFixed(4),
  });
  const made = await api<Made>(`/upload?${q}`, {
    method: "POST",
    body: file,
  });
  return { ...made, from: [width, height] as [number, number] };
}

/** The site's icon, svg or png. */
export async function uploadIcon(file: File) {
  if (!/^image\/(svg\+xml|png)$/.test(file.type))
    throw new Error("Favicon chỉ nhận svg hoặc png.");
  if (file.size > UPLOAD_MAX) throw new Error("File quá nặng.");
  return api<{ icon: Settings["icon"]; files: Files }>(
    "/upload?slot=icon&slug=site",
    { method: "POST", body: file },
  );
}

/** The music, or an effect: made ready by audio.ts. */
export const uploadSound = (name: "music" | Effect, data: Blob) =>
  api<{ src: string; files: Files }>(`/upload?slot=sound&slug=${name}`, {
    method: "POST",
    body: data,
  });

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

/** A file as it is: the site's, or, until it's there, the upload itself. */
export const fileAt = (src: string, files: Files) => {
  const id = files[`public${src}`];
  return id ? `/studio/api/file?id=${id}&as=${src.split(".").pop()}` : src;
};

/** Where the studio shows a picture from: the site, or, until it's there, the
 *  upload itself. */
export const showing = (src: string, files: Files, width = 640) => {
  if (files[`public${src}`]) return fileAt(src, files);
  return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75`;
};

/** The same for a video (the small one is enough here). */
export const playing = (src: string, files: Files) =>
  fileAt(`${src}-${sizesOf(src)[1]}.mp4`, files);
