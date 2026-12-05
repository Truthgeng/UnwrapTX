import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@anchor-lang/core"],
  outputFileTracingRoot: process.cwd(),
  // Fonts read at runtime by the gift link preview image.
  outputFileTracingIncludes: { "/g/[gift]/opengraph-image": ["./src/lib/og/fonts/**"] },
  turbopack: { root: process.cwd() },
};

export default nextConfig;
