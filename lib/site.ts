import { type PageKey, settings } from "@/lib/settings";

// Single source of truth for the site map.
// Names follow the "UI Design" page in Figma (Web - VOL 2).
export const navItems = [
  { href: "/", label: "Work", figmaNode: "10:1089" },
  { href: "/about", label: "About", figmaNode: "1:7" },
  { href: "/gallery", label: "Gallery", figmaNode: "1:9" },
] as const;

/** The browser tab's title on Work, and on a page without its own. */
export const siteTitle = settings.title;
/** All projects', About's and Gallery's own title and description, for their
 *  `metadata` (the site's fill in for what's left out: app/layout.tsx). */
export const metaOf = (page: PageKey) => ({
  ...settings.pages?.[page],
  alternates: { canonical: `/${page}` },
});
/** On a project: "InfiLogis - Hiếu". */
export const titleOf = (name: string) => `${name} - ${settings.name}`;
export const siteUrl = "https://www.minhhieu.design";
export const { email, phone } = settings;

// "All projects" on Work (bottom right): every project (Figma 69:3939).
export const allProjects = "/all";

/** Whether a menu item is lit on this page. Work ("/") stays lit on its own
 *  pages (all projects). */
export const isActive = (href: string, pathname: string) =>
  href === "/"
    ? pathname === "/" || pathname === allProjects
    : pathname === href || pathname.startsWith(`${href}/`);

// The social profiles.
export const socials: { name: string; href?: string }[] = settings.socials.map(
  ([name, href]) => ({ name, href }),
);
