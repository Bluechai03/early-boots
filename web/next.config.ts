import path from "node:path";
import type { NextConfig } from "next";

const strapi = process.env.STRAPI_URL;

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The sample content is outside this folder, in cms/sample-content.
  turbopack: { root: path.join(__dirname, "..") },
  outputFileTracingRoot: path.join(__dirname, ".."),
  // Pictures come from Strapi through this website, so visitors never need its address.
  rewrites: async () => (strapi ? [{ source: "/uploads/:path*", destination: `${strapi}/uploads/:path*` }] : []),
  images: {
    localPatterns: [
      { pathname: "/uploads/**", search: "" },
      { pathname: "/_next/static/media/**", search: "" },
    ],
  },
};

export default nextConfig;
