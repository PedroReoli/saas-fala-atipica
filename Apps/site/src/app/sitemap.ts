import type { MetadataRoute } from 'next'
import { publicPaths, siteOrigin } from '../publication'

export const dynamic = 'force-static'

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = siteOrigin()
  return origin ? publicPaths.map(path => ({ url: origin + path })) : []
}
