import data from "@/content/settings.json";
import type { Img } from "@/lib/work";

// What the whole site shares: content/settings.json, edited in the studio's
// Settings (docs/STUDIO.md).
export type Tag = {
  name: string;
  /** After "I want to see" in the search at rest; its name, if none. */
  said?: string;
};
/** What a page says of itself in the tab, in search results and in link
 *  previews. */
export type PageMeta = { title?: string; description?: string };
export type PageKey = "all" | "about" | "gallery";
/** Every effect the site has a sound for: the interface's five, then the
 *  games'. (Here and not in lib/sound.ts, which is the browser's: the studio's
 *  server checks against it too.) */
export const EFFECTS = [
  ...(["hover", "click", "scroll", "open", "close"] as const),
  ...(["launch", "paddle", "wall", "brick", "flap"] as const),
  ...(["point", "milestone", "over"] as const),
];
export type Effect = (typeof EFFECTS)[number];
/** Volumes in percent, 0–200: 100 is the level the site was tuned at. A file
 *  is brought to the loudness of the sound it stands in for; none: the site's
 *  own, made in code. */
export type SoundSettings = {
  music: { src?: string; volume: number };
  effects: { volume: number; files?: Partial<Record<Effect, string>> };
};
export const VOLUME_MAX = 200;
export type Settings = {
  /** The browser tab's title on Work, and on a page without its own. */
  title: string;
  /** Ends a project's: "InfiLogis - Hiếu". */
  name: string;
  /** Under the title in search results and link previews. */
  description: string;
  /** The other pages' own; what's left out is the site's, above. */
  pages?: Partial<Record<PageKey, PageMeta>>;
  /** The tab's icon, and an iPhone's home screen's. (/favicon.ico, for what
   *  asks for that, is made along with them.) */
  icon: { main: string; apple: string };
  /** The link preview of every page but a project's, 1200:630. */
  og: Img;
  email: string;
  phone: string;
  socials: [name: string, url: string][];
  /** The buttons of the search, in this order. */
  tags: Tag[];
  sound: SoundSettings;
};

export const settings = data as unknown as Settings;
