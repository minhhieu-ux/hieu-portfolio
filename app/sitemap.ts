import type { MetadataRoute } from "next";
import { allProjects, navItems, siteUrl } from "@/lib/site";
import { projects, slugOf } from "@/lib/work";

// Every page there is; a project added in the studio is in it by itself.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...[...navItems.map((n) => n.href), allProjects].map((path) => ({
      url: path === "/" ? siteUrl : siteUrl + path,
    })),
    ...projects.map((p) => ({
      url: `${siteUrl}/${slugOf(p)}`,
      images: [siteUrl + p.cover.desktop.src],
    })),
  ];
}
