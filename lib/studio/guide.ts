import type { Entry } from "@/lib/work";

// The studio's rules for pictures and videos, in one place: the sizes beside
// every upload, the checks on it and what the server makes of it all come
// from here (and docs/IMAGE-GUIDELINE.md says the same).
export type Slot =
  | "desktop"
  | "video"
  | "gallery"
  | "clip" // a case study's video
  | "shot" // Gallery: a picture
  | "reel" // Gallery: a video
  | "portrait"
  | "share" // the link preview
  | "icon";
/** A video's still is made from the video itself, as jpeg: `poster` for the
 *  Gallery's, `still` for a case study's. */
export type ImageSlot =
  Exclude<Slot, "video" | "reel" | "clip" | "icon"> | "poster" | "still";
export const isStill = (s: ImageSlot) => s === "poster" || s === "still";

export type Guide = {
  title: string;
  /** What to export. */
  width: number;
  height?: number; // none: any height
  ratio?: string; // said only where it helps
  formats: string;
  accept: string;
  /** The finished file's limit, KB. */
  kb: number;
};

export const GUIDES: Record<Slot, Guide> = {
  desktop: {
    title: "Ảnh",
    width: 2400,
    height: 1800,
    ratio: "4:3",
    formats: "webp",
    accept: "image/webp",
    kb: 350,
  },
  video: {
    title: "Video",
    width: 1280,
    height: 960,
    ratio: "4:3",
    formats: "mp4 hoặc mov (H.264)",
    accept: "video/mp4,video/quicktime,video/webm",
    kb: 1500,
  },
  gallery: {
    title: "Ảnh",
    width: 2400,
    formats: "webp",
    accept: "image/webp",
    kb: 350,
  },
  clip: {
    title: "Video",
    width: 1920,
    formats: "mp4 hoặc mov (H.264)",
    accept: "video/mp4,video/quicktime,video/webm",
    kb: 2500,
  },
  shot: {
    title: "Ảnh",
    width: 1200,
    height: 900,
    formats: "webp",
    accept: "image/webp",
    kb: 100,
  },
  reel: {
    title: "Video",
    width: 1280,
    height: 960,
    formats: "mp4 hoặc mov (H.264)",
    accept: "video/mp4,video/quicktime,video/webm",
    kb: 800,
  },
  portrait: {
    title: "Ảnh chân dung",
    width: 1050,
    height: 1210,
    ratio: "210:242 (đứng, gần vuông)",
    formats: "webp",
    accept: "image/webp",
    kb: 120,
  },
  share: {
    title: "Ảnh khi gửi link",
    width: 2400,
    height: 1260,
    formats: "webp",
    accept: "image/webp",
    kb: 300,
  },
  icon: {
    title: "Favicon",
    width: 512,
    height: 512,
    formats: "svg hoặc png",
    accept: "image/svg+xml,image/png",
    kb: 50,
  },
};

/** The sounds: what's lighter goes up as it is, the rest is made into m4a in
 *  the browser. */
export type Audio = "music" | "effect";
export const AUDIO: Record<
  Audio,
  { kb: number; seconds: number; bitrate: number }
> = {
  music: { kb: 3000, seconds: 240, bitrate: 96000 },
  effect: { kb: 100, seconds: 5, bitrate: 128000 },
};
export const AUDIO_FORMATS = "mp3, m4a hoặc wav";

export const ONLY_WEBP = "Chỉ nhận ảnh webp. Hãy xuất lại ảnh sang webp.";

/** Shape of a recording on a coloured card in the Gallery. */
export const FRAMED = 1280 / 746;
export const POSTER = { width: 1280, height: undefined, kb: 100 };
/** A tall composite may weigh more. */
export const TALL_KB = 500;
/** Longest and best video, seconds. */
export const VIDEO_MAX = 20;
export const VIDEO_GOOD = [4, 8] as const;
/** The wall runs on several screens of cards; fewer would leave holes. */
export const SHOTS_MIN = 12;
/** What goes to the server in one go: Vercel takes 4.5 MB at most. */
export const UPLOAD_MAX = 4 * 1024 * 1024;

/** Letters: two lines on Work; the overview of a project. */
export const SHORT_MAX = 64;
export const INTRO_MAX = 260;

/** What a project still needs before it can go live. */
export const missing = (p: Partial<Entry>) =>
  [
    !p.name && "tên",
    !p.cover?.desktop && "ảnh cover",
    !p.short && "mô tả ngắn",
    !p.intro && "đoạn giới thiệu",
    !p.year && "năm",
    !p.services?.length && "ít nhất một dịch vụ",
    !p.tags?.length && "ít nhất một tag tìm kiếm",
  ].filter((m) => m !== false);
