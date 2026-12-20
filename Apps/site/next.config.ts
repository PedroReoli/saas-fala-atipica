import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'export',
  outputFileTracingRoot: process.cwd(),
  experimental: { cpus: 2 },
  trailingSlash: true,
  images: {
    unoptimized: true
  }
};

export default nextConfig;
