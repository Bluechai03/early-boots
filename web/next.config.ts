import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Pictures come from Strapi through this website, so visitors never need its address.
  rewrites: async () => [{ source: "/uploads/:path*", destination: `${process.env.STRAPI_URL}/uploads/:path*` }],
  images: { localPatterns: [{ pathname: "/uploads/**", search: "" }] },
};

export default nextConfig;
