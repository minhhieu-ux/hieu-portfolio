import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

// (/studio says noindex itself, which only works if it may be read)
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/studio/api" },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
