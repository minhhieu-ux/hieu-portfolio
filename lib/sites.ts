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
  /** The header's height, in the files' own px. */
  bar: Record<View, number>;
  /** The header lies over the page's top and scrolls away with it: it's in
   *  the tiles, there are no -bar files. */
  float?: boolean;
  /** Shown on desktop only: no mobile view to switch to (no m files). */
  desktopOnly?: boolean;
  pages: SitePage[];
  /** A one-page site's sections, in place of pages: where each starts, in the
   *  tiles' px from the top. */
  jumps?: { id: string; label: string; d: number; m: number }[];
  /** Where the header's links are, in % of its width: [page or jump, left, width]. */
  links: Record<View, [to: string, left: number, width: number][]>;
  /** The mobile header's menu button, in % of its width (if it has one). */
  menu?: [left: number, width: number];
  /** A menu down the window's right side, on desktop: it stays put, once,
   *  while the page (width.d without it) scrolls. rail-top.webp and
   *  rail-bottom.webp, white in between; the sizes in the files' own px. */
  rail?: { width: number; top: number; bottom: number };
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

export const teslaSite: Site = {
  name: "Tesla Education",
  url: "tesla.edu.vn",
  base: "/images/work/tesla/site",
  color: "#0a43c4",
  backdrop: "/images/work/tesla/blur.webp",
  width: { d: 1920, m: 786 },
  bar: { d: 118, m: 236 },
  float: true,
  pages: [
    {
      id: "home",
      label: "Home",
      d: tiles(2400, 4, 2125),
      m: tiles(3000, 7, 1149),
    },
    {
      id: "about",
      label: "About us",
      d: tiles(2400, 3, 2342),
      m: tiles(3000, 7, 526),
    },
    {
      id: "admissions",
      label: "Admissions",
      d: tiles(2400, 3, 1664),
      m: tiles(3000, 4, 2057),
    },
    {
      id: "academics",
      label: "Academics",
      d: tiles(2400, 3, 1951),
      m: tiles(3000, 5, 1823),
    },
    {
      id: "life",
      label: "Student life",
      d: tiles(2400, 2, 1675),
      m: tiles(3000, 4, 67),
    },
    {
      id: "news",
      label: "School news",
      d: tiles(2400, 2, 266),
      m: tiles(3000, 3, 488),
    },
  ],
  links: {
    d: [
      ["home", 1.4, 7.4],
      ["about", 31.4, 6.9],
      ["admissions", 38.4, 7.2],
      ["academics", 45.7, 7.2],
      ["life", 53, 7.5],
      ["news", 60.6, 8],
    ],
    m: [["home", 3, 18]],
  },
  menu: [84, 13],
};

export const powershopSite: Site = {
  name: "PowerShop",
  url: "PowerShop Sivadon",
  base: "/images/work/powershop/site",
  color: "#f58426",
  backdrop: "/images/work/powershop/blur.webp",
  width: { d: 1920, m: 747 },
  bar: { d: 84, m: 214 },
  pages: [
    {
      id: "home",
      label: "Home",
      d: tiles(2400, 5, 2332),
      m: tiles(3000, 10, 2554),
    },
  ],
  jumps: [
    { id: "top", label: "Home", d: 0, m: 0 },
    { id: "service", label: "Service", d: 2667, m: 4393 },
    { id: "expertise", label: "Expertise", d: 6617, m: 14321 },
    { id: "why", label: "Why us", d: 8518, m: 20416 },
    { id: "project", label: "Project", d: 12909, m: 29206 },
  ],
  links: {
    d: [
      ["top", 1.4, 9.4],
      ["service", 12.4, 5.4],
      ["expertise", 19.6, 6.2],
      ["project", 27.6, 5],
    ],
    m: [["top", 3, 34]],
  },
  menu: [87, 11],
};

export const vuonuomSite: Site = {
  name: "Yesi Ventures",
  url: "vuonuom.com",
  base: "/images/work/vuon-uom/site",
  color: "#275fff",
  backdrop: "/images/work/vuon-uom/blur.webp",
  width: { d: 1728, m: 786 },
  bar: { d: 102, m: 150 },
  pages: [
    {
      id: "home",
      label: "Home",
      d: tiles(2400, 3, 1467),
      m: tiles(3000, 6, 2948),
    },
    {
      id: "about",
      label: "About",
      d: tiles(2400, 1, 1695),
      m: tiles(3000, 2, 667),
    },
    {
      id: "advisory",
      label: "Advisory",
      d: tiles(2400, 3, 242),
      m: tiles(3000, 4, 952),
    },
    {
      id: "partners",
      label: "Partners",
      d: tiles(2400, 2, 263),
      m: tiles(3000, 3, 1882),
    },
    {
      id: "news",
      label: "News",
      d: tiles(2400, 2, 674),
      m: tiles(3000, 4, 175),
    },
    {
      id: "contact",
      label: "Contact",
      d: tiles(2400, 1, 1012),
      m: tiles(3000, 2, 2290),
    },
  ],
  links: {
    d: [
      ["home", 5.4, 8.6],
      ["home", 35.8, 4.2],
      ["about", 41.5, 4],
      ["advisory", 47.2, 5],
      ["partners", 54, 4.8],
      ["news", 60.5, 3.8],
      ["contact", 85.4, 9.2],
    ],
    m: [["home", 3, 34]],
  },
  menu: [87, 11],
};

// Arctos and Viet Son: photographed from the live sites (their long, pinned
// scenes left out), so their headers are in the tiles.
export const arctosSite: Site = {
  name: "Arctos",
  url: "arctos-main.myshopify.com",
  base: "/images/work/arctos/site",
  color: "#14161a",
  backdrop: "/images/work/arctos/blur.webp",
  width: { d: 1920, m: 786 },
  bar: { d: 100, m: 144 },
  float: true,
  pages: [
    {
      id: "home",
      label: "Home",
      d: tiles(2400, 6, 303),
      m: tiles(3000, 6, 2890),
    },
    {
      id: "all",
      label: "Collection",
      d: tiles(2400, 2, 384),
      m: tiles(3000, 3, 2588),
    },
    {
      id: "product",
      label: "Product",
      d: tiles(2400, 3, 895),
      m: tiles(3000, 5, 918),
    },
    {
      id: "lookbook",
      label: "Lookbook",
      d: tiles(2400, 4, 2387),
      m: tiles(3000, 6, 158),
    },
    {
      id: "about",
      label: "Our story",
      d: tiles(2400, 3, 1371),
      m: tiles(3000, 4, 2954),
    },
    {
      id: "store",
      label: "Stores",
      d: tiles(2400, 2, 2120),
      m: tiles(3000, 3, 1850),
    },
    {
      id: "journal",
      label: "Journal",
      d: tiles(2400, 1, 1249),
      m: tiles(3000, 3, 1572),
    },
  ],
  links: {
    d: [
      ["home", 2, 9.5],
      ["all", 12.6, 15],
      ["lookbook", 28, 4.8],
      ["about", 33, 5.8],
      ["journal", 39, 4.4],
    ],
    m: [["home", 3, 36]],
  },
  menu: [86, 11],
};

export const vietsonSite: Site = {
  name: "Viet Son",
  url: "vietson.vn",
  base: "/images/work/viet-son/site",
  color: "#0d66b5",
  backdrop: "/images/work/viet-son/blur.webp",
  width: { d: 1860, m: 786 },
  bar: { d: 100, m: 120 },
  float: true,
  desktopOnly: true,
  pages: [
    {
      id: "home",
      label: "Home",
      d: tiles(2400, 6, 720),
      m: [],
    },
    {
      id: "about",
      label: "About",
      d: tiles(2400, 4, 1200),
      m: [],
    },
  ],
  links: { d: [["home", 0, 34]], m: [] },
  rail: { width: 60, top: 150, bottom: 618 },
};

export const lamluuSite: Site = {
  name: "Lam Luu",
  url: "lamsaving.com",
  base: "/images/work/lam-luu/site",
  color: "#c8201f",
  backdrop: "/images/work/lam-luu/blur.webp",
  width: { d: 1920, m: 786 },
  bar: { d: 76, m: 330 },
  float: true,
  pages: [
    {
      id: "home",
      label: "Home",
      d: tiles(2400, 1, 1363),
      m: tiles(3000, 1, 2010),
    },
    {
      id: "hunter",
      label: "Hunter x Hunter",
      d: tiles(2400, 2, 503),
      m: tiles(3000, 2, 328),
    },
    {
      id: "onair",
      label: "On Air",
      d: tiles(2400, 2, 499),
      m: tiles(3000, 2, 124),
    },
    {
      id: "sculpture",
      label: "Sculpture",
      d: tiles(2400, 2, 1182),
      m: tiles(3000, 2, 690),
    },
  ],
  links: {
    d: [
      ["home", 0.5, 7],
      ["home", 77.5, 4],
      ["hunter", 83.5, 4],
    ],
    m: [["home", 2, 32]],
  },
  menu: [50, 48],
};

export const evaSite: Site = {
  name: "EVA",
  url: "eva-identity.com",
  base: "/images/work/eva/site",
  color: "#0b1fd0",
  backdrop: "/images/work/eva/blur.webp",
  width: { d: 1920, m: 786 },
  bar: { d: 110, m: 160 },
  float: true,
  pages: [
    {
      id: "home",
      label: "English",
      d: tiles(2400, 3, 1185),
      m: tiles(3000, 4, 174),
    },
    {
      id: "vie",
      label: "Vietnamese",
      d: tiles(2400, 3, 1268),
      m: tiles(3000, 4, 444),
    },
  ],
  links: {
    d: [
      ["home", 3, 10],
      ["home", 92, 3],
      ["vie", 95, 3],
    ],
    m: [
      ["home", 3, 40],
      ["home", 70, 13],
      ["vie", 83, 13],
    ],
  },
};
