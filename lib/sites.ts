// Websites a visitor can click through inside a case study
// (components/site-mockup.tsx). Each page is the design itself, exported
// from Figma and cut into tiles (public/<base>/<page>-<view>-<n>.webp), its
// header apart (<page>-<view>-bar.webp) so it stays put while the page
// scrolls under it. d: desktop, 1920 wide; m: mobile, 375 wide at 2x.
// A site that's online and lets itself be framed is shown for real instead
// (`live`). Webflow's demo addresses and Shopify refuse to be framed, so
// Tesla and Arctos stay as pictures.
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
  /** The real website, running in the window. Of its pages only the first
   *  tile of the first one is used, until the site has loaded. */
  live?: string;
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

export const lamluuSite: Site = {
  name: "Lam Luu",
  url: "lamsaving.com",
  live: "https://lamsaving.com/",
  base: "/images/work/lam-luu/site",
  color: "#c8201f",
  backdrop: "/images/work/lam-luu/blur.webp",
  width: { d: 1920, m: 786 },
  bar: { d: 76, m: 330 },
  float: true,
  pages: [{ id: "home", label: "Home", d: [2400], m: [3000] }],
  links: { d: [], m: [] },
};

export const evaSite: Site = {
  name: "EVA",
  url: "eva-identity.com",
  live: "https://eva-identity.com/",
  base: "/images/work/eva/site",
  color: "#0b1fd0",
  backdrop: "/images/work/eva/blur.webp",
  width: { d: 1920, m: 786 },
  bar: { d: 110, m: 160 },
  float: true,
  pages: [{ id: "home", label: "Home", d: [2400], m: [3000] }],
  links: { d: [], m: [] },
};

export const spinSite: Site = {
  name: "Spin Industry",
  url: "Spin Industry",
  base: "/images/work/spin-industry/site",
  color: "#14161a",
  backdrop: "/images/work/spin-industry/blur.webp",
  width: { d: 1729, m: 750 },
  bar: { d: 108, m: 150 },
  float: true,
  pages: [
    {
      id: "home",
      label: "Home",
      d: tiles(2400, 4, 1258),
      m: tiles(3000, 7, 1832),
    },
    {
      id: "capital",
      label: "SpinCapital",
      d: tiles(2400, 2, 699),
      m: tiles(3000, 3, 1061),
    },
    {
      id: "nft",
      label: "SpinNFT",
      d: tiles(2400, 2, 659),
      m: tiles(3000, 3, 773),
    },
    {
      id: "game",
      label: "SpinGame",
      d: tiles(2400, 2, 595),
      m: tiles(3000, 3, 661),
    },
    {
      id: "wallet",
      label: "SpinWallet",
      d: tiles(2400, 2, 595),
      m: tiles(3000, 3, 489),
    },
  ],
  links: {
    d: [
      ["home", 11, 11.5],
      ["home", 37, 6],
      ["capital", 43.3, 6.2],
    ],
    m: [["home", 3, 17]],
  },
  menu: [83.5, 12],
};

export const balloonSite: Site = {
  name: "The Balloon House",
  url: "The Balloon House",
  base: "/images/work/balloon-house/site",
  color: "#d4622a",
  backdrop: "/images/work/balloon-house/blur.webp",
  width: { d: 1920, m: 750 },
  bar: { d: 48, m: 0 },
  float: true,
  desktopOnly: true,
  pages: [
    { id: "home", label: "Product", d: [2400, 2400, 1731], m: [] },
    { id: "about", label: "About us", d: [2400, 1684], m: [] },
    { id: "cart", label: "Cart", d: [1270], m: [] },
    { id: "payment", label: "Payment", d: [1696], m: [] },
    { id: "contact", label: "Contact", d: [1355], m: [] },
  ],
  links: {
    d: [
      ["about", 79.5, 5.3],
      ["home", 86.4, 3.1],
      ["contact", 91, 4.8],
    ],
    m: [],
  },
};

export const sonicLoansSite: Site = {
  name: "Sonic Loans",
  url: "Sonic Loans",
  base: "/images/work/sonic-loans/site",
  color: "#ff6a13",
  backdrop: "/images/work/sonic-loans/blur.webp",
  width: { d: 1920, m: 750 },
  bar: { d: 96, m: 0 },
  float: true,
  desktopOnly: true,
  pages: [{ id: "home", label: "Home", d: tiles(2400, 4, 1950), m: [] }],
  jumps: [
    { id: "top", label: "Home", d: 0, m: 0 },
    { id: "types", label: "Loans", d: 2212, m: 0 },
    { id: "faq", label: "FAQ", d: 3552, m: 0 },
    { id: "steps", label: "How to apply", d: 5976, m: 0 },
    { id: "docs", label: "Documents", d: 6838, m: 0 },
    { id: "why", label: "Why us", d: 7726, m: 0 },
    { id: "footer", label: "Contact", d: 10664, m: 0 },
  ],
  links: {
    d: [
      ["top", 8.2, 13.3],
      ["top", 38.5, 3],
      ["types", 43, 4.2],
      ["why", 49, 4.3],
      ["steps", 55, 4],
      ["footer", 60.5, 4],
      ["steps", 81.5, 10.3],
    ],
    m: [],
  },
};

export const vietsonLogisticsSite: Site = {
  name: "Vietson Logistics",
  url: "vietson-logistics.webflow.io",
  base: "/images/work/vietson-logistics/site",
  color: "#006bb8",
  backdrop: "/images/work/vietson-logistics/blur.webp",
  width: { d: 1712, m: 750 },
  bar: { d: 75, m: 0 },
  float: true,
  desktopOnly: true,
  pages: [{ id: "home", label: "Home", d: tiles(2400, 4, 1280), m: [] }],
  jumps: [
    { id: "top", label: "Home", d: 0, m: 0 },
    { id: "intro", label: "About us", d: 1080, m: 0 },
    { id: "service", label: "Services", d: 2160, m: 0 },
    { id: "solutions", label: "Solutions", d: 3240, m: 0 },
    { id: "figures", label: "In numbers", d: 4560, m: 0 },
    { id: "careers", label: "Careers", d: 7146, m: 0 },
    { id: "news", label: "News", d: 8162, m: 0 },
    { id: "partners", label: "Partners", d: 9170, m: 0 },
    { id: "contact", label: "Contact", d: 9800, m: 0 },
  ],
  links: {
    d: [
      ["top", 3, 8],
      ["intro", 15, 5.5],
      ["service", 21.3, 4],
      ["careers", 26, 4.5],
      ["news", 32.3, 3.5],
      ["contact", 90, 6.5],
    ],
    m: [],
  },
};
