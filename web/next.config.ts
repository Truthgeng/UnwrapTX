import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@anchor-lang/core"],
  outputFileTracingRoot: process.cwd(),
  turbopack: { root: process.cwd() },
};

export default nextConfig;
