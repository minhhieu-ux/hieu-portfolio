import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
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
