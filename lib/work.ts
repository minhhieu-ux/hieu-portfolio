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
import project03 from "@/public/images/work/project-03/cover.webp";
import tidiExpress from "@/public/images/work/tidi-express/cover.webp";
import project05 from "@/public/images/work/project-05/cover.webp";
import project06 from "@/public/images/work/project-06/cover.webp";
import { infilogisSite, type Site } from "@/lib/sites";

// Projects on the Work page, in list order. Pictures live in
// public/images/work/<slug> (2400 wide). A project whose case study isn't
// ready yet is `soon`: its cover, a name and "coming soon", no pictures.

/** One card of the case study: a picture, shown whole in its own
 *  proportions, or a website to click through (components/site-mockup.tsx). */
export type Picture = { img: StaticImageData } | { site: Site };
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
  { ...SOON, name: "Orée", cover: oreeCover, tint: "#e8b41a" },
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
    ...SOON,
    name: "Tidi Express",
    client: "Tidi Express",
    cover: tidiExpress,
    tint: "#ff2559",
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
