import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Pictures keep a month in the browser: the studio never uses a file name
  // twice; done by hand, a changed picture needs a new name too.
  images: { minimumCacheTTL: 60 * 60 * 24 * 31 },
  // Old addresses still lead to the page (Work is the front page; ?p= too).
  redirects: async () => [
    { source: "/work", destination: "/", permanent: true },
    { source: "/work/all", destination: "/all", permanent: true },
    { source: "/playground", destination: "/gallery", permanent: true },
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
