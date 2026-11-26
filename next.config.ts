import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Photos are placeholders served from /public; switch to next/image once final assets land.
  images: { unoptimized: true },
  // Old URLs from the first version of the site → merged pages.
  async redirects() {
    return [
      { source: "/our-craft", destination: "/our-story", permanent: true },
      { source: "/bakery", destination: "/our-story", permanent: true },
      { source: "/our-location", destination: "/visit", permanent: true },
    ];
  },
};

export default nextConfig;
