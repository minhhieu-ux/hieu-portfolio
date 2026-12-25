// Single source of truth for the site map.
// Names follow the "UI Design" page in Figma (Web - VOL 2).
export const navItems = [
  { href: "/work", label: "Work", figmaNode: "10:1089" },
  { href: "/about", label: "About", figmaNode: "1:7" },
  { href: "/playground", label: "Playground", figmaNode: "1:9" },
] as const;

/** The browser tab's title, the same on every page. */
export const siteTitle = "Hiếu - Digital Creative Designer";
export const email = "hi@minhhieu.design";

// "All project" on Work (bottom right): every project (Figma 69:3939).
export const allProjects = "/work/all";

// About (Figma 61:3010): the phone line under the email, and the social
// profiles.
export const phone = "+84 343 313 383";
export const socials: { name: string; href?: string }[] = [
  { name: "Linkedin", href: "https://www.linkedin.com/in/ngo-mhieu/" },
  { name: "Instagram", href: "https://www.instagram.com/ngo.mhieu/" },
  { name: "Dribbble", href: "https://dribbble.com/ngo-mhieu" },
];
