// Websites a visitor can click through inside a case study
// (components/site-mockup.tsx). Each page is the design itself, exported
// from Figma and cut into tiles (public/<base>/<page>-<view>-<n>.webp), its
// header apart (<page>-<view>-bar.webp) so it stays put while the page
// scrolls under it. d: desktop, 1920 wide; m: mobile, 375 wide at 2x.
export type View = "d" | "m";
export type SitePage = {
  id: string;
  label: string;
  /** Heights of its tiles, in the files' own px. */
  d: number[];
  m: number[];
};
export type Site = {
  name: string;
  url: string;
  base: string;
  /** Its own colour, on the menu's page in use. */
  color: string;
  /** Behind the browser: the project's cover, blurred. */
  backdrop: string;
  width: Record<View, number>;
  bar: Record<View, number>;
  pages: SitePage[];
  /** Where the header's links are, in % of its width: [page, left, width]. */
  links: Record<View, [page: string, left: number, width: number][]>;
  /** The mobile header's menu button, in % of its width. */
  menu: [left: number, width: number];
};

const tiles = (size: number, full: number, last: number) => [
  ...Array<number>(full).fill(size),
  last,
];

export const infilogisSite: Site = {
  name: "InfiLogis",
  url: "infilogis.vn",
  base: "/images/work/infilogis/site",
  color: "#f04523",
  backdrop: "/images/work/infilogis/blur.webp",
  width: { d: 1920, m: 750 },
  bar: { d: 89, m: 248 },
  pages: [
    {
      id: "home",
      label: "Home",
      d: tiles(2400, 5, 385),
      m: tiles(3000, 8, 812),
    },
    {
      id: "solutions",
      label: "Solutions",
      d: tiles(2400, 3, 609),
      m: tiles(3000, 5, 2728),
    },
    {
      id: "products",
      label: "Products",
      d: tiles(2400, 5, 48),
      m: tiles(3000, 9, 1710),
    },
    {
      id: "integration",
      label: "Integration",
      d: tiles(2400, 1, 2185),
      m: tiles(3000, 2, 2812),
    },
    {
      id: "story",
      label: "Our Story",
      d: tiles(2400, 3, 625),
      m: tiles(3000, 6, 492),
    },
    {
      id: "insights",
      label: "Insights",
      d: tiles(2400, 1, 2140),
      m: tiles(3000, 2, 2708),
    },
    {
      id: "contact",
      label: "Contact",
      d: tiles(2400, 0, 1785),
      m: tiles(3000, 1, 1088),
    },
  ],
  links: {
    d: [
      ["home", 7.5, 13],
      ["solutions", 34, 7],
      ["products", 42, 6.3],
      ["integration", 49.3, 7],
      ["story", 57.3, 6.5],
      ["insights", 64.7, 6],
      ["contact", 91.6, 8.4],
    ],
    m: [["home", 3, 48]],
  },
  menu: [86, 12],
};
