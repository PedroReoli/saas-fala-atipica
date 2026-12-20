import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  output: 'export',
  generateBuildId: async () => process.env.FALA_BUILD_REVISION || null,
  outputFileTracingRoot: process.cwd(),
  experimental: { cpus: 2 },
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
}

export default nextConfig
