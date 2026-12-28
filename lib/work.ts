import data from "@/content/projects.json";
import type { App } from "@/lib/apps";
import { APPS, SITES, type Play } from "@/lib/blocks";
import type { Site } from "@/lib/sites";
import { slugify } from "@/lib/slug";

// Projects on the Work page, in list order. Pictures live in
// public/images/work/<slug> (2400 wide). A project whose case study isn't
// ready yet is `soon`: its cover, a name and "coming soon", no pictures.

/** A picture in public/. Its name is never used again for another one:
 *  browsers keep it for a month (next.config.ts). */
export type Img = { src: string; width: number; height: number };

/** A project's cover. */
export type Cover = {
  /** 4:3. Everywhere, unless one of the two below takes its place. */
  desktop: Img;
  /** 4:3, with room for the name: over the desktop one at the top of the case
   *  study on phones and tablets. */
  mobile?: Img;
  /** 4:3, silent, a loop: its card in All projects plays it (card-video.tsx).
   *  The files are <video>-1280.mp4 and <video>-800.mp4. */
  video?: string;
};

/** Names with a website: linked wherever they come up in a case study. */
export const sites: Record<string, string> = {
  Gydient: "https://gydient.com/",
};

/** A picture or, with it as its still, a silent loop (<video>-1920.mp4 and
 *  -960.mp4), whole. Two `half` ones in a row stand side by side. */
export type Shown = { img: Img; video?: string; half?: boolean };
/** One card of the case study: a picture, shown whole in its own
 *  proportions, or something to play with: a website to click through
 *  (components/site-mockup.tsx), an app to tap through (app-mockup.tsx) or
 *  Orée's wordmark and stickers (oree-play.tsx) or EVA#2's artists
 *  (eva-play.tsx) or Vietson's footer (vietson-footer.tsx)
 *  or two of Tesla's sections (tesla-live.tsx). */
export type Picture = Shown | { site: Site } | { app: App } | { play: Play };
export type Project = {
  name: string;
  cover: Cover;
  /** The colour behind a cover that is a logo on one flat colour: it always
   *  shows whole, the colour filling the rest (see `coverFit`). */
  flat?: string;
  /** Its square in the minimap on the Work page. */
  tint: string;
  /** One line about it beside the reel on Work: two lines at most there
   *  (60 or so letters), no full stop. */
  short: string;
  intro: string;
  /** What was done (never who: that's `credits`), in Title Case; the first
   *  one is what the lists call the project. */
  services: string[];
  gallery: Picture[]; // in this order
  client?: string;
  year?: number;
  /** Still being worked on: an "In progress" badge beside its year. */
  ongoing?: boolean;
  studio?: string;
  /** Pages to open in a new tab, under "Live demo". */
  demo?: [label: string, url: string][];
  soon?: boolean;
  /** Not on the real site yet. */
  draft?: boolean;
  /** Its link preview, 1200×630. */
  og: string;
  /** The team, shown beside the details (Figma 60:2706): any label, and who,
   *  one name a line. */
  credits?: [label: string, names: string][];
};

/** As it's written in content/projects.json: the built parts by name. */
export type Entry = Omit<Project, "gallery"> & {
  /** Behind the mockups: the cover, blurred. */
  backdrop?: string;
  gallery: (Shown | { site: string } | { app: string } | { play: Play })[];
};

// The projects themselves are in content/projects.json, in list order: edited
// in the studio (/studio, docs/STUDIO.md) or by hand. The order: dark
// covers and light ones in turn, and no two of a colour, or two logos on a
// plain colour (`flat`), side by side, in the reel, the minimap and the three
// columns of All projects. The first one is in focus when Work opens
// (FEATURED, below).
const shown = (data as unknown as Entry[]).filter(
  // A draft shows only while working on the site, never on the real one
  (e) =>
    e.name &&
    e.cover.desktop &&
    (!e.draft || process.env.NODE_ENV === "development"),
);
export const projects: Project[] = shown.map((e) => ({
  ...e,
  gallery: e.gallery.flatMap((g): Picture[] => {
    // (A cover changed in the studio brings its own blur for the mockups)
    const behind = e.backdrop ? { backdrop: e.backdrop } : {};
    if ("site" in g)
      return SITES[g.site] ? [{ site: { ...SITES[g.site], ...behind } }] : [];
    if ("app" in g)
      return APPS[g.app] ? [{ app: { ...APPS[g.app], ...behind } }] : [];
    return [g];
  }),
}));

/** Its address: "EVA#2" is at /eva-2. (Renaming a project moves it.) */
export const slugOf = (p: Project) => slugify(p.name);

/** How a cover sits in its frame: filling it, or (a logo) whole. The same
 *  wherever it shows, so it opens and closes without a jump. */
export const coverFit = (p: Project) =>
  p.flat
    ? ({ objectFit: "contain", backgroundColor: p.flat } as const)
    : ({ objectFit: "cover" } as const);

/** What kind of work it was, in a word or two (or that it's on its way). */
export const kindOf = (p: Project) => (p.soon ? "Coming soon" : p.services[0]);

/** The strip on the Work page: each project once, in a loop. The wheel needs
 *  eight or so to stay full. */
export const reel: Project[] = projects;

/** The slot in focus when the page opens. */
export const FEATURED = 0;
