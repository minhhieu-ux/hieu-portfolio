import type { StaticImageData } from "next/image";
import sundance08 from "@/public/images/work/sundance/08.webp";
import sundance05 from "@/public/images/work/sundance/05.webp";
import sundance03 from "@/public/images/work/sundance/03.webp";
import sundance06 from "@/public/images/work/sundance/06.webp";
import sundance02 from "@/public/images/work/sundance/02.webp";
import sundance01 from "@/public/images/work/sundance/01.webp";
import sundance07 from "@/public/images/work/sundance/07.webp";
import sundance04 from "@/public/images/work/sundance/04.webp";
import nike_run02 from "@/public/images/work/nike-run/02.webp";
import nike_run01 from "@/public/images/work/nike-run/01.webp";
import nike_run03 from "@/public/images/work/nike-run/03.webp";
import nike_run04 from "@/public/images/work/nike-run/04.webp";
import nike_run06 from "@/public/images/work/nike-run/06.webp";
import nike_run05 from "@/public/images/work/nike-run/05.webp";
import nike_run08 from "@/public/images/work/nike-run/08.webp";
import nike_run07 from "@/public/images/work/nike-run/07.webp";
import kunsthalle_basel06 from "@/public/images/work/kunsthalle-basel/06.webp";
import kunsthalle_basel01 from "@/public/images/work/kunsthalle-basel/01.webp";
import kunsthalle_basel02 from "@/public/images/work/kunsthalle-basel/02.webp";
import kunsthalle_basel04 from "@/public/images/work/kunsthalle-basel/04.webp";
import kunsthalle_basel07 from "@/public/images/work/kunsthalle-basel/07.webp";
import kunsthalle_basel05 from "@/public/images/work/kunsthalle-basel/05.webp";
import kunsthalle_basel03 from "@/public/images/work/kunsthalle-basel/03.webp";
import kunsthalle_basel08 from "@/public/images/work/kunsthalle-basel/08.webp";
import tudum_global01 from "@/public/images/work/tudum-global/01.webp";
import tudum_global02 from "@/public/images/work/tudum-global/02.webp";
import tudum_global03 from "@/public/images/work/tudum-global/03.webp";
import tudum_global04 from "@/public/images/work/tudum-global/04.webp";
import tudum_global06 from "@/public/images/work/tudum-global/06.webp";
import tudum_global05 from "@/public/images/work/tudum-global/05.webp";
import tudum_global08 from "@/public/images/work/tudum-global/08.webp";
import tudum_global07 from "@/public/images/work/tudum-global/07.webp";
import melissa04 from "@/public/images/work/melissa/04.webp";
import melissa05 from "@/public/images/work/melissa/05.webp";
import melissa06 from "@/public/images/work/melissa/06.webp";
import melissa07 from "@/public/images/work/melissa/07.webp";
import melissa01 from "@/public/images/work/melissa/01.webp";
import melissa02 from "@/public/images/work/melissa/02.webp";
import melissa08 from "@/public/images/work/melissa/08.webp";
import melissa03 from "@/public/images/work/melissa/03.webp";

// Projects on the Work page, in list order: five of the studio projects
// from portorocha.com/all, with their pictures (public/images/work/<slug>,
// 1600 wide, from the project pages). Intros are short summaries of those
// pages. Years are best guesses from the pages — check them, and fill in
// `role` with what you did on each.
export type Picture = { img: StaticImageData };
export type Project = {
  name: string;
  cover: StaticImageData;
  client: string;
  year: number;
  services: string[];
  intro: string;
  gallery: Picture[]; // each shown whole, in its own proportions, in this order
  role?: string;
  studio?: string;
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

const STUDIO = "Porto Rocha";

export const projects: Project[] = [
  {
    name: "Sundance Film Festival",
    cover: sundance08,
    client: "Sundance Institute",
    year: 2023,
    services: ["Brand identity", "Motion", "Interactive", "Tone of voice"],
    intro:
      "An evergreen identity for the Sundance Film Festival. Instead of a new look every year, a logo built like a film frame, a narrator's voice and a flexible system carry the festival from posters to trailers.",
    gallery: [
      { img: sundance05 },
      { img: sundance03 },
      { img: sundance06 },
      { img: sundance02 },
      { img: sundance01 },
      { img: sundance07 },
      { img: sundance04 },
    ],
  },
  {
    name: "Nike Run",
    cover: nike_run02,
    client: "Nike",
    year: 2025,
    services: ["Brand identity", "Motion", "Interactive", "Strategy"],
    intro:
      "A rebrand that puts running back at the heart of Nike: a new RUNSWOOSH mark, bold type and a direct voice, built as a modular system for every touchpoint around the world.",
    gallery: [
      { img: nike_run01 },
      { img: nike_run03 },
      { img: nike_run04 },
      { img: nike_run06 },
      { img: nike_run05 },
      { img: nike_run08 },
      { img: nike_run07 },
    ],
  },
  {
    name: "Kunsthalle Basel",
    cover: kunsthalle_basel06,
    client: "Kunsthalle Basel",
    year: 2025,
    services: ["Identity", "Custom typeface", "Website", "Motion"],
    intro:
      "An identity and website for one of Switzerland's leading contemporary art spaces: a monogram that fuses K and B, a custom serif for headlines, two colour modes and an editorial site.",
    gallery: [
      { img: kunsthalle_basel01 },
      { img: kunsthalle_basel02 },
      { img: kunsthalle_basel04 },
      { img: kunsthalle_basel07 },
      { img: kunsthalle_basel05 },
      { img: kunsthalle_basel03 },
      { img: kunsthalle_basel08 },
    ],
  },
  {
    name: "Tudum Global",
    cover: tudum_global01,
    client: "Netflix",
    year: 2023,
    services: ["Event identity", "3D", "Illustration", "Motion"],
    intro:
      "The identity for Netflix Tudum 2023 in São Paulo: a 3D wordmark, Netflix-inspired illustrations by five Brazilian artists and one system from the stage to the merch.",
    gallery: [
      { img: tudum_global02 },
      { img: tudum_global03 },
      { img: tudum_global04 },
      { img: tudum_global06 },
      { img: tudum_global05 },
      { img: tudum_global08 },
      { img: tudum_global07 },
    ],
  },
  {
    name: "Melissa",
    cover: melissa04,
    client: "Melissa",
    year: 2024,
    services: ["Brand evolution", "Campaign", "Art direction", "3D"],
    intro:
      "A brand evolution for the Brazilian shoe brand: a double-M monogram for its premium line and the transit-inspired Melissa Station campaign for its 2024 global push.",
    gallery: [
      { img: melissa05 },
      { img: melissa06 },
      { img: melissa07 },
      { img: melissa01 },
      { img: melissa02 },
      { img: melissa08 },
      { img: melissa03 },
    ],
  },
].map((p) => ({ studio: STUDIO, role: "Designer", ...p }));

/** The strip on the Work page: the projects round twice, so the wheel is
 *  always full. A slot's project is projects[slot % projects.length]. */
export const reel: Project[] = [...projects, ...projects];

/** The slot in focus when the page opens. */
export const FEATURED = 0;
