import type { StaticImageData } from "next/image";
import infilogisCover from "@/public/images/work/infilogis/cover.webp";
import infilogis01 from "@/public/images/work/infilogis/01.webp";
import infilogis02 from "@/public/images/work/infilogis/02.webp";
import infilogis03 from "@/public/images/work/infilogis/03.webp";
import infilogis04 from "@/public/images/work/infilogis/04.webp";
import infilogis05 from "@/public/images/work/infilogis/05.webp";
import infilogis06 from "@/public/images/work/infilogis/06.webp";
import infilogis07 from "@/public/images/work/infilogis/07.webp";
import infilogis08 from "@/public/images/work/infilogis/08.webp";
import infilogis09 from "@/public/images/work/infilogis/09.webp";
import infilogis10 from "@/public/images/work/infilogis/10.webp";
import infilogis11 from "@/public/images/work/infilogis/11.webp";
import oreeCover from "@/public/images/work/oree/cover.webp";
import oree01 from "@/public/images/work/oree/01.webp";
import oree02 from "@/public/images/work/oree/02.webp";
import oree03 from "@/public/images/work/oree/03.webp";
import oree04 from "@/public/images/work/oree/04.webp";
import oree05 from "@/public/images/work/oree/05.webp";
import oree06 from "@/public/images/work/oree/06.webp";
import oree07 from "@/public/images/work/oree/07.webp";
import project03 from "@/public/images/work/project-03/cover.webp";
import tidiExpress from "@/public/images/work/tidi-express/cover.webp";
import tidi01 from "@/public/images/work/tidi-express/01.webp";
import tidi02 from "@/public/images/work/tidi-express/02.webp";
import tidi03 from "@/public/images/work/tidi-express/03.webp";
import tidi04 from "@/public/images/work/tidi-express/04.webp";
import tidi05 from "@/public/images/work/tidi-express/05.webp";
import tidi06 from "@/public/images/work/tidi-express/06.webp";
import tidi07 from "@/public/images/work/tidi-express/07.webp";
import tidi08 from "@/public/images/work/tidi-express/08.webp";
import project05 from "@/public/images/work/project-05/cover.webp";
import project06 from "@/public/images/work/project-06/cover.webp";
import { tidiApp, type App } from "@/lib/apps";
import { infilogisSite, type Site } from "@/lib/sites";

// Projects on the Work page, in list order. Pictures live in
// public/images/work/<slug> (2400 wide). A project whose case study isn't
// ready yet is `soon`: its cover, a name and "coming soon", no pictures.

/** One card of the case study: a picture, shown whole in its own
 *  proportions, or something to play with: a website to click through
 *  (components/site-mockup.tsx), an app to tap through (app-mockup.tsx) or
 *  Orée's wordmark and stickers (oree-play.tsx). */
export type Picture =
  { img: StaticImageData } | { site: Site } | { app: App } | { play: "oree" };
export type Project = {
  name: string;
  cover: StaticImageData;
  /** Its square in the minimap on the Work page. */
  tint: string;
  intro: string;
  services: string[];
  gallery: Picture[]; // in this order
  client?: string;
  year?: number;
  role?: string;
  studio?: string;
  soon?: boolean;
  /** The team, shown beside the details (Figma 60:2706): Art Direction,
   *  Designer, Developer, Others. Only the ones filled in show, but Art Direction and Designer always do ("Minh Hiếu" until filled in). */
  credits?: Partial<Record<(typeof CREDITS)[number], string>>;
};

export const CREDITS = [
  "Art Direction",
  "Designer",
  "Developer",
  "Others",
] as const;

const SOON = {
  soon: true,
  services: [],
  gallery: [],
  intro: "Case study coming soon.",
} satisfies Partial<Project>;

export const projects: Project[] = [
  // The featured one: in focus when Work opens (FEATURED, below).
  {
    name: "Orée",
    cover: oreeCover,
    tint: "#e8b41a",
    client: "Orée",
    role: "Designer",
    services: ["Brand identity", "Logo", "Packaging", "Poster"],
    intro:
      "An identity for Orée, a bakery, café and co-working space in Thanh Hóa. The O is an eye that looks around; big letters, the city's 36 and a handful of bright stickers carry it from tote bags to posters.",
    gallery: [
      { play: "oree" },
      { img: oree02 },
      { img: oree01 },
      { img: oree04 },
      { img: oree03 },
      { img: oree05 },
      { img: oree06 },
      { img: oree07 },
    ],
  },
  {
    name: "InfiLogis",
    cover: infilogisCover,
    tint: "#f04523",
    client: "InfiLogis",
    year: 2024, // from the dates in the design: check
    role: "Designer",
    services: ["Website", "UI design", "Design system", "Responsive"],
    intro:
      "A website for InfiLogis, an order, warehouse and transport platform for e-commerce. One modular system, with a photo grid that shifts in and out of focus, carries every page from desktop to mobile.",
    gallery: [
      { site: infilogisSite },
      { img: infilogis02 },
      { img: infilogis01 },
      { img: infilogis04 },
      { img: infilogis03 },
      { img: infilogis05 },
      { img: infilogis07 },
      { img: infilogis06 },
      { img: infilogis09 },
      { img: infilogis08 },
      { img: infilogis10 },
      { img: infilogis11 },
    ],
  },
  // Names still to come for 03, 05 and 06.
  { ...SOON, name: "Project 03", cover: project03, tint: "#c99f6e" },
  {
    name: "Tidi Express",
    cover: tidiExpress,
    tint: "#ff2559",
    client: "Tidi Express",
    year: 2024, // from the file's name (12-24): check
    role: "Designer",
    services: ["Mobile app", "UI design", "Design system"],
    intro:
      "A delivery app for Tidi Express. Pick a point on the map, describe the parcel, choose how to pay, then follow the driver all the way to the door.",
    gallery: [
      { app: tidiApp },
      { img: tidi01 },
      { img: tidi02 },
      { img: tidi07 },
      { img: tidi03 },
      { img: tidi04 },
      { img: tidi05 },
      { img: tidi06 },
      { img: tidi08 },
    ],
  },
  { ...SOON, name: "Project 05", cover: project05, tint: "#2b62a8" },
  { ...SOON, name: "Project 06", cover: project06, tint: "#7a78f0" },
];

/** What kind of work it was, in a word or two (or that it's on its way). */
export const kindOf = (p: Project) => (p.soon ? "Coming soon" : p.services[0]);

/** The strip on the Work page: the projects round twice, so the wheel is
 *  always full. A slot's project is projects[slot % projects.length]. */
export const reel: Project[] = [...projects, ...projects];

/** The slot in focus when the page opens. */
export const FEATURED = 0;
