import type { StaticImageData } from "next/image";
import data from "@/content/gallery.json";
import type { Img } from "@/lib/work";
import cryptoWallet from "@/public/images/shots/crypto-wallet.webp";
import dashboardDark from "@/public/images/shots/dashboard-dark.webp";
import dashboardLight from "@/public/images/shots/dashboard-light.webp";
import dashboardModernAdmin from "@/public/images/shots/dashboard-modern-admin.webp";
import sMoneyDashboardDark from "@/public/images/shots/s-money-dashboard-dark.webp";
import sMoneyDashboardLight from "@/public/images/shots/s-money-dashboard-light.webp";
import vetClinicEmpty from "@/public/images/shots/vet-clinic-empty.webp";
import vetClinic from "@/public/images/shots/vet-clinic.webp";

// The Gallery showreel. What's in it and in which order is in
// content/gallery.json, edited in the studio (docs/STUDIO.md): pictures
// (1200×900), silent loops (two sizes each, NAME-1280.mp4 and NAME-800.mp4;
// `image` is the still shown until one plays), and, by name, the screens
// below that come alive, which are built here. A shot with a `back` is a
// dashboard drawn in both themes: its card flips between them. `href` is the
// source shot, for reference: the showreel doesn't link out.

/** As it's written in content/gallery.json. */
export type ShotEntry =
  | { live: string; title: string }
  | {
      title: string;
      image: Img;
      video?: { src: string; bg: string; full?: boolean };
      href?: string;
    };

export type Shot = {
  title: string;
  href?: string;
  image: StaticImageData | Img;
  /** The same screen in the other theme: the card flips to it. */
  back?: StaticImageData;
  /** Labels for the two faces of a flipping card. */
  faces?: [string, string];
  /** Makes the screen come alive (front face, and the back of a flipping card). */
  motion?: Motion;
  backMotion?: Motion;
  /** Its content fades out, then in again piece by piece. */
  fade?: Fade;
  /** A loop: its file (less the size), and the card's colour. */
  video?: { src: string; bg: string; full?: boolean }; // `full`: a 4:3 film, filling the card
};

// Live dashboards: figures count up and charts draw in, over the still shot.
// Each figure is covered by a patch of its card's colour that shows the
// number counting, then fades away to the shot's own pixels, so the screen
// ends exactly as designed. Boxes are in the shot's own pixels (1200×900):
// [x, y, width, height] of the ink, measured from the images.
export type Count = {
  at: [number, number, number, number];
  text: string; // the final figure, as printed
  size: number; // font size, shot px
  weight?: number;
  mono?: boolean;
  dim?: number; // this many trailing characters in the softer ink
};
export type Motion = {
  bg: string; // the card colour behind the figures
  ink: string;
  soft?: string; // ink for `dim`
  counts: Count[];
  draws?: [number, number, number, number][]; // charts that draw in left → right
};

// A screen whose content comes and goes: `empty` is the same shot with
// nothing on the screen; each piece is a box of the shot itself (its own
// pixels: [x, y, width, height]), in the order they come in.
export type Fade = {
  shot: StaticImageData;
  empty: StaticImageData;
  pieces: [number, number, number, number][];
};

const dashboardFigures = (bg: string, ink: string): Motion => ({
  bg,
  ink,
  counts: [
    { at: [314, 380, 197, 45], text: "$10.080", size: 58, weight: 600 },
    { at: [363, 507, 66, 18], text: "$3.236", size: 23, weight: 700 },
    { at: [564, 507, 64, 18], text: "$3.764", size: 23, weight: 700 },
    { at: [764, 507, 62, 18], text: "$1.800", size: 23, weight: 700 },
    { at: [964, 507, 62, 18], text: "$1.200", size: 23, weight: 700 },
    { at: [313, 673, 31, 19], text: "86", size: 27, weight: 600 },
  ],
  draws: [[727, 286, 375, 120]],
});
const sMoneyFigures = (
  bg: string,
  ink: string,
  x: [number, number, number],
  chart: number[],
): Motion => ({
  bg,
  ink,
  counts: [
    {
      at: [x[0], 205, 110, 16],
      text: "$10.256.00",
      size: 20,
      weight: 700,
      mono: true,
    },
    {
      at: [x[1], 205, 99, 16],
      text: "$2.802.00",
      size: 20,
      weight: 700,
      mono: true,
    },
    {
      at: [x[2], 205, 99, 16],
      text: "$7.454.00",
      size: 20,
      weight: 700,
      mono: true,
    },
  ],
  draws: [chart as [number, number, number, number]],
});

const shot = (id: string) => `https://dribbble.com/shots/${id}`;

/** The screens that come alive, by the name the studio knows them by. */
export const LIVE: Record<string, Shot> = {
  dashboard: {
    title: "Dashboard",
    href: shot("24224682-Dashboard-Light"),
    image: dashboardLight,
    back: dashboardDark,
    faces: ["Light", "Dark"],
    motion: dashboardFigures("#ffffff", "#000000"),
    backMotion: dashboardFigures("#16171b", "#ffffff"),
  },
  sMoney: {
    title: "S Money Dashboard",
    href: shot("22189342-S-Money-Dashboard-Light"),
    image: sMoneyDashboardLight,
    back: sMoneyDashboardDark,
    faces: ["Light", "Dark"],
    motion: sMoneyFigures(
      "#fafeff",
      "#2a2b2f",
      [181, 505, 829],
      [196, 328, 584, 132],
    ),
    backMotion: sMoneyFigures(
      "#292c31",
      "#f6fbff",
      [313, 593, 873],
      [328, 328, 496, 132],
    ),
  },
  modernAdmin: {
    title: "Dashboard — Modern Admin UI",
    href: shot("26638262-Dashboard-Modern-Admin-UI"),
    image: dashboardModernAdmin,
    motion: {
      bg: "#ffffff",
      ink: "#000000",
      soft: "#9a9a9a",
      counts: [
        {
          at: [260, 195, 120, 29],
          text: "253,056",
          size: 38,
          weight: 500,
          dim: 4,
        },
        {
          at: [462, 195, 91, 29],
          text: "12,375",
          size: 38,
          weight: 500,
          dim: 4,
        },
        {
          at: [664, 195, 101, 29],
          text: "23,845",
          size: 38,
          weight: 500,
          dim: 4,
        },
        { at: [257, 336, 48, 17], text: "$125K", size: 21, weight: 500 },
        { at: [950, 667, 96, 29], text: "$483K", size: 37, weight: 700 },
        { at: [257, 758, 47, 17], text: "$125K", size: 21, weight: 500 },
      ],
      draws: [
        [255, 390, 278, 78],
        [580, 328, 254, 146],
      ],
    },
  },
  crypto: {
    title: "Crypto Wallet",
    href: shot("23923345-Crypto-Wallet"),
    image: cryptoWallet,
    motion: {
      bg: "#ffffff",
      ink: "#111111",
      counts: [
        { at: [468, 238, 67, 20], text: "3.782", size: 27, weight: 600 },
        {
          at: [467, 275, 91, 13],
          text: "~ $210.863.00",
          size: 16,
          weight: 600,
        },
      ],
      draws: [[463, 352, 272, 96]],
    },
  },
  vetClinic: {
    title: "Vet Clinic — Mobile App",
    image: vetClinic,
    fade: {
      shot: vetClinic,
      empty: vetClinicEmpty,
      pieces: [
        [608, 209, 98, 52], // menu, avatar
        [858, 209, 138, 52], // scan, alerts, chat
        [610, 287, 128, 137], // the three counts
        [738, 287, 128, 137],
        [866, 287, 128, 137],
        [610, 452, 80, 40], // filters
        [690, 452, 106, 40],
        [796, 452, 115, 40],
        [911, 452, 97, 40],
        [610, 504, 384, 80], // the queue
        [610, 584, 384, 80],
        [610, 664, 384, 80],
        [610, 769, 136, 32], // the wards
        [610, 808, 384, 87],
        [610, 895, 384, 70],
        [596, 965, 412, 93], // the menu, to the screen's foot
      ],
    },
  },
};

/** The showreel, in reading order: cards fill the columns row by row. Best
 *  with neighbours that differ in tone, and the flipping dashboards and the
 *  loops apart (few of them ever play at once). */
export const showreel: Shot[] = (data as ShotEntry[]).flatMap((e) =>
  "live" in e
    ? LIVE[e.live]
      ? [{ ...LIVE[e.live], title: e.title }]
      : []
    : [e],
);
