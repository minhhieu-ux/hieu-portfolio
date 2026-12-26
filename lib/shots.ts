import type { StaticImageData } from "next/image";
import addNewCard from "@/public/images/shots/add-new-card.webp";
import calendarTodo from "@/public/images/shots/calendar-todo.webp";
import checkoutEcommerce from "@/public/images/shots/checkout-ecommerce.webp";
import cinematicStreamingMockup from "@/public/images/shots/cinematic-streaming-mockup.webp";
import cinematicStreaming from "@/public/images/shots/cinematic-streaming.webp";
import cryptoWallet from "@/public/images/shots/crypto-wallet.webp";
import dashboardDark from "@/public/images/shots/dashboard-dark.webp";
import dashboardLight from "@/public/images/shots/dashboard-light.webp";
import dashboardModernAdmin from "@/public/images/shots/dashboard-modern-admin.webp";
import emailWithAi from "@/public/images/shots/email-with-ai.webp";
import generatePostAi from "@/public/images/shots/generate-post-ai.webp";
import landingHero from "@/public/images/shots/landing-hero.webp";
import loginScreen from "@/public/images/shots/login-screen.webp";
import myPortfolio from "@/public/images/shots/my-portfolio.webp";
import notifications from "@/public/images/shots/notifications.webp";
import portfolioLoader from "@/public/images/shots/portfolio-loader.webp";
import portfolioMenu from "@/public/images/shots/portfolio-menu.webp";
import psychologyAiApp from "@/public/images/shots/psychology-ai-app.webp";
import sMoneyDashboardDark from "@/public/images/shots/s-money-dashboard-dark.webp";
import sMoneyDashboardLight from "@/public/images/shots/s-money-dashboard-light.webp";
import sMoneyOnboarding from "@/public/images/shots/s-money-onboarding.webp";
import sidebarMinimal from "@/public/images/shots/sidebar-minimal.webp";
import signUp from "@/public/images/shots/sign-up.webp";
import taskManagement from "@/public/images/shots/task-management.webp";
import vetClinicEmpty from "@/public/images/shots/vet-clinic-empty.webp";
import vetClinic from "@/public/images/shots/vet-clinic.webp";
import vietsonLogisticsFooter from "@/public/images/shots/vietson-logistics-footer.webp";
import vietsonSteelHero from "@/public/images/shots/vietson-steel-hero.webp";
import vietsonSteelLetter from "@/public/images/shots/vietson-steel-letter.webp";
import vietsonSteelMenu from "@/public/images/shots/vietson-steel-menu.webp";
import zeuspostLogo from "@/public/images/shots/zeuspost-logo.webp";

// Shots from Hieu's Dribbble (https://dribbble.com/ngo-mhieu), for the
// Gallery showreel. Images saved at 1200×900 in public/images/shots. A shot with a
// `back` is a dashboard drawn in both themes: its card flips between them.
// `href` is the source shot, for reference: the showreel doesn't link out.
//
// Six more cards are screen recordings of his websites: silent loops in
// public/videos/playground, each at two sizes (NAME-1280.mp4, NAME-800.mp4),
// shown on a coloured card. `image` is the still shown until one plays.

export const dribbble = "https://dribbble.com/ngo-mhieu";

export type Shot = {
  title: string;
  href?: string;
  image: StaticImageData;
  /** The same screen in the other theme: the card flips to it. */
  back?: StaticImageData;
  /** Labels for the two faces of a flipping card. */
  faces?: [string, string];
  /** Makes the screen come alive (front face, and the back of a flipping card). */
  motion?: Motion;
  backMotion?: Motion;
  /** Its content fades out, then in again piece by piece. */
  fade?: Fade;
  /** A recording: its file name (less the size), and the card's colour. */
  video?: { file: string; bg: string; full?: boolean }; // `full`: a 4:3 film, filling the card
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

const S = {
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
  cinematic: {
    title: "Cinematic Streaming App",
    href: shot("26606842-Cinematic-Streaming-App-UI-Dark-Mode"),
    image: cinematicStreaming,
  },
  cinematicMockup: {
    title: "Cinematic Streaming — Mockup",
    href: shot("26638287-Mockup-Cinematic-Streaming-App"),
    image: cinematicStreamingMockup,
  },
  portfolio: {
    title: "My Portfolio",
    href: shot("25702781-My-Portfolio"),
    image: myPortfolio,
  },
  generatePost: {
    title: "Generate post with AI",
    href: shot("25695412-Generate-post-with-AI"),
    image: generatePostAi,
  },
  tasks: {
    title: "Task management",
    href: shot("25665700-Task-management"),
    image: taskManagement,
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
  psychology: {
    title: "Psychology & AI — Mobile App",
    href: shot("23885966-Psychology-AI-Mobile-App"),
    image: psychologyAiApp,
  },
  calendar: {
    title: "Calendar & To-do list",
    href: shot("23869107-Calendar-To-do-list-User-Interface"),
    image: calendarTodo,
  },
  email: {
    title: "Email with AI",
    href: shot("23925791-Email-with-AI-UI-Design"),
    image: emailWithAi,
  },
  checkout: {
    title: "Checkout — E-commerce",
    href: shot("22698912-Checkout-Ecommerce"),
    image: checkoutEcommerce,
  },
  addCard: {
    title: "Add new card — Checkout",
    href: shot("22698226-Add-new-card-Checkout"),
    image: addNewCard,
  },
  landing: {
    title: "Landing Page — Hero Header",
    href: shot("22708287-Landing-Page-Hero-Header"),
    image: landingHero,
  },
  signUp: {
    title: "Sign up",
    href: shot("22688679-Sign-up-Screen"),
    image: signUp,
  },
  login: {
    title: "Login",
    href: shot("24235634-Login-Screen"),
    image: loginScreen,
  },
  onboarding: {
    title: "S Money — Onboarding",
    href: shot("22506445-S-Money-Onboading"),
    image: sMoneyOnboarding,
  },
  notifications: {
    title: "Notifications",
    href: shot("22327233-Notifications-User-Interface"),
    image: notifications,
  },
  sidebar: {
    title: "Sidebar — Minimal",
    href: shot("22170855-Sidebar-Minimal-S-Money"),
    image: sidebarMinimal,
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
  // How the logo is made, in one move (drawn from the Figma vectors): two
  // circles, the construction lines, the Z, its colours, the wordmark.
  zeuspost: {
    title: "Zeuspost — Making the logo",
    image: zeuspostLogo,
    video: { file: "zeuspost-logo", bg: "#ffffff", full: true },
  },
  logisticsFooter: {
    title: "Vietson Logistics — Footer",
    image: vietsonLogisticsFooter,
    video: { file: "vietson-logistics-footer", bg: "#0a63b0" },
  },
  steelHero: {
    title: "Vietson — Hero",
    image: vietsonSteelHero,
    video: { file: "vietson-steel-hero", bg: "#c9d6e2" },
  },
  steelMenu: {
    title: "Vietson — Menu",
    image: vietsonSteelMenu,
    video: { file: "vietson-steel-menu", bg: "#4fc65a" },
  },
  steelLetter: {
    title: "Vietson — Testimonials",
    image: vietsonSteelLetter,
    video: { file: "vietson-steel-letter", bg: "#0b2a4a" },
  },
  portfolioLoader: {
    title: "Hiếu — Loader",
    image: portfolioLoader,
    video: { file: "portfolio-loader", bg: "#14161a" },
  },
  portfolioMenu: {
    title: "Hiếu — Menu",
    image: portfolioMenu,
    video: { file: "portfolio-menu", bg: "#dff064" },
  },
} satisfies Record<string, Shot>;

/** The showreel, in reading order: cards fill the columns row by row, so
 *  neighbours differ in tone, and the two flipping dashboards and the
 *  recordings sit apart (few of them ever play at once). */
export const showreel: Shot[] = [
  S.dashboard,
  S.portfolioMenu,
  S.cinematic,
  S.portfolio,
  S.modernAdmin,
  S.tasks,
  S.logisticsFooter,
  S.vetClinic,
  S.cinematicMockup,
  S.crypto,
  S.landing,
  S.sMoney,
  S.steelHero,
  S.zeuspost,
  S.psychology,
  S.email,
  S.login,
  S.portfolioLoader,
  S.generatePost,
  S.signUp,
  S.checkout,
  S.steelMenu,
  S.calendar,
  S.addCard,
  S.onboarding,
  S.steelLetter,
  S.notifications,
  S.sidebar,
];
