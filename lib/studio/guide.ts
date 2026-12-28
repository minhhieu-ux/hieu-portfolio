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
  | "portrait";
/** A gallery video's still is made from the video itself. */
export type ImageSlot = Exclude<Slot, "video" | "reel" | "clip"> | "poster";

export type Guide = {
  title: string;
  /** What to export. */
  width: number;
  height?: number; // none: any height
  ratio: string;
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
    formats: "webp, jpg hoặc png",
    accept: "image/webp,image/jpeg,image/png,image/avif",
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
    ratio: "3:2, 4:3 hoặc 16:9",
    formats: "webp, jpg hoặc png",
    accept: "image/webp,image/jpeg,image/png,image/avif",
    kb: 350,
  },
  clip: {
    title: "Video",
    width: 1920,
    ratio: "tự do, đẹp nhất 16:9, 3:2 hoặc 4:3",
    formats: "mp4 hoặc mov (H.264)",
    accept: "video/mp4,video/quicktime,video/webm",
    kb: 2500,
  },
  shot: {
    title: "Ảnh",
    width: 1200,
    height: 900,
    ratio: "4:3",
    formats: "webp, jpg hoặc png",
    accept: "image/webp,image/jpeg,image/png,image/avif",
    kb: 100,
  },
  reel: {
    title: "Video",
    width: 1280,
    height: 960,
    ratio: "4:3, hoặc quay màn hình ngang đặt trên nền màu",
    formats: "mp4 hoặc mov (H.264)",
    accept: "video/mp4,video/quicktime,video/webm",
    kb: 800,
  },
  portrait: {
    title: "Ảnh chân dung",
    width: 1050,
    height: 1210,
    ratio: "210:242 (đứng, gần vuông)",
    formats: "webp, jpg hoặc png",
    accept: "image/webp,image/jpeg,image/png,image/avif",
    kb: 120,
  },
};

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

export const TEXT = {
  name: "Tên dự án, cũng là địa chỉ của trang. Đổi tên là đổi địa chỉ, link đã gửi sẽ hỏng.",
  short:
    "Tiếng Anh, một câu, khoảng 60 ký tự để vừa 2 dòng ở màn Work. Không chấm cuối câu.",
  intro:
    "Tiếng Anh, 2–3 câu (150–260 ký tự): dự án là gì, cho ai, điểm nổi bật.",
  services:
    "Mỗi dòng một dịch vụ, viết hoa chữ đầu (Website Design). Không ghi chức danh như Designer. Dòng đầu là loại dự án hiện ở danh sách.",
  credits:
    "Tự đặt nhãn cho từng dự án (Designer, Photographer, Lecturer…). Mỗi dòng một tên, không dùng dấu phẩy. Hiện đúng thứ tự này.",
  tint: "Ô vuông của dự án ở mép phải màn Work. Lấy màu chính của cover.",
  flat: "Chỉ dùng khi cover là logo trên nền một màu: logo luôn hiện trọn, phần thừa phủ màu này. Nhập đúng màu nền của ảnh.",
  order:
    "Xen kẽ cover đậm và nhạt, không để hai dự án cùng màu cạnh nhau. Dự án đầu tiên hiện giữa màn Work.",
};
export const SHORT_MAX = 64;

/** What a project still needs before it can go live. */
export const missing = (p: Partial<Entry>) =>
  [
    !p.name && "tên",
    !p.cover?.desktop && "ảnh cover",
    !p.short && "mô tả ngắn",
    !p.intro && "đoạn giới thiệu",
    !p.year && "năm",
    !p.services?.length && "ít nhất một dịch vụ",
  ].filter((m) => m !== false);
