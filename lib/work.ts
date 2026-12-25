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
import teslaCover from "@/public/images/work/tesla/cover.webp";
import tesla01 from "@/public/images/work/tesla/01.webp";
import tesla02 from "@/public/images/work/tesla/02.webp";
import tesla03 from "@/public/images/work/tesla/03.webp";
import tesla04 from "@/public/images/work/tesla/04.webp";
import tesla05 from "@/public/images/work/tesla/05.webp";
import tesla06 from "@/public/images/work/tesla/06.webp";
import tesla07 from "@/public/images/work/tesla/07.webp";
import powershopCover from "@/public/images/work/powershop/cover.webp";
import powershop01 from "@/public/images/work/powershop/01.webp";
import powershop02 from "@/public/images/work/powershop/02.webp";
import powershop03 from "@/public/images/work/powershop/03.webp";
import powershop04 from "@/public/images/work/powershop/04.webp";
import powershop05 from "@/public/images/work/powershop/05.webp";
import powershop06 from "@/public/images/work/powershop/06.webp";
import powershop07 from "@/public/images/work/powershop/07.webp";
import ctvtlCover from "@/public/images/work/c-tvtl/cover.webp";
import ctvtl01 from "@/public/images/work/c-tvtl/01.webp";
import ctvtl02 from "@/public/images/work/c-tvtl/02.webp";
import ctvtl03 from "@/public/images/work/c-tvtl/03.webp";
import ctvtl04 from "@/public/images/work/c-tvtl/04.webp";
import ctvtl05 from "@/public/images/work/c-tvtl/05.webp";
import ctvtl06 from "@/public/images/work/c-tvtl/06.webp";
import vuonuomCover from "@/public/images/work/vuon-uom/cover.webp";
import vuonuom01 from "@/public/images/work/vuon-uom/01.webp";
import vuonuom02 from "@/public/images/work/vuon-uom/02.webp";
import vuonuom03 from "@/public/images/work/vuon-uom/03.webp";
import vuonuom04 from "@/public/images/work/vuon-uom/04.webp";
import vuonuom05 from "@/public/images/work/vuon-uom/05.webp";
import vuonuom06 from "@/public/images/work/vuon-uom/06.webp";
import vuonuom07 from "@/public/images/work/vuon-uom/07.webp";
import vuonuom08 from "@/public/images/work/vuon-uom/08.webp";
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
import { ctvtlApp, tidiApp, type App } from "@/lib/apps";
import {
  infilogisSite,
  powershopSite,
  teslaSite,
  vuonuomSite,
  type Site,
} from "@/lib/sites";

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
  /** Pages to open in a new tab, under "Live demo". */
  demo?: [label: string, url: string][];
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
    name: "Tesla Education",
    cover: teslaCover,
    tint: "#f9a72b",
    client: "Tesla Education",
    role: "Designer",
    services: ["Website", "UI design", "Responsive", "Webflow"],
    intro:
      "A website for Tesla Education, an international school in Ho Chi Minh City. Warm colours, handwritten headings, arches borrowed from the building and a chameleon in uniform walk parents through the school. Two pages are rebuilt in Webflow, with their motion.",
    demo: [
      ["Home", "https://demo-tesla.webflow.io/"],
      ["About us", "https://demo-tesla.webflow.io/about-us"],
    ],
    gallery: [
      { site: teslaSite },
      { img: tesla01 },
      { img: tesla02 },
      { img: tesla04 },
      { img: tesla03 },
      { img: tesla05 },
      { img: tesla06 },
      { img: tesla07 },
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
  {
    name: "PowerShop Thailand",
    cover: powershopCover,
    tint: "#c99f6e",
    client: "PowerShop Sivadon",
    year: 2024, // from the file's name (09-24) and its footer
    role: "Designer",
    services: ["Website", "UI design", "Responsive"],
    intro:
      "A one-page website for PowerShop, an air conditioner and home appliance service in Thailand. Every service, partner and step of a job is on one long page, for homes and businesses alike.",
    gallery: [
      { site: powershopSite },
      { img: powershop01 },
      { img: powershop02 },
      { img: powershop03 },
      { img: powershop05 },
      { img: powershop06 },
      { img: powershop04 },
      { img: powershop07 },
    ],
  },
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
  {
    name: "C-TVTL",
    cover: ctvtlCover,
    tint: "#0f85ff",
    client: "C-TVTL",
    year: 2025, // from the dates in the design: check
    role: "Designer",
    services: ["Mobile app", "UI design", "User flow"],
    intro:
      "A counselling app for students and their parents. Take a short survey to see how you're doing, book an expert, then talk it through by chat or video call.",
    gallery: [
      { app: ctvtlApp },
      { img: ctvtl01 },
      { img: ctvtl02 },
      { img: ctvtl03 },
      { img: ctvtl04 },
      { img: ctvtl05 },
      { img: ctvtl06 },
    ],
  },
  {
    name: "Vườn Ươm",
    cover: vuonuomCover,
    tint: "#7a78f0",
    client: "Yesi Ventures",
    year: 2025, // from its footer
    role: "Designer",
    services: ["Website", "UI design", "Responsive"],
    intro:
      "A website for Vườn Ươm, an incubator for young blockchain founders by Yesi Ventures. Calm serif headlines and one bright blue take a startup from first idea to its programs, advisors and partners.",
    gallery: [
      { site: vuonuomSite },
      { img: vuonuom01 },
      { img: vuonuom02 },
      { img: vuonuom03 },
      { img: vuonuom04 },
      { img: vuonuom05 },
      { img: vuonuom06 },
      { img: vuonuom07 },
      { img: vuonuom08 },
    ],
  },
  // Its name is still to come.
  { ...SOON, name: "Project 05", cover: project05, tint: "#2b62a8" },
];

/** What kind of work it was, in a word or two (or that it's on its way). */
export const kindOf = (p: Project) => (p.soon ? "Coming soon" : p.services[0]);

/** The strip on the Work page: the projects round twice, so the wheel is
 *  always full. A slot's project is projects[slot % projects.length]. */
export const reel: Project[] = [...projects, ...projects];

/** The slot in focus when the page opens. */
export const FEATURED = 0;
