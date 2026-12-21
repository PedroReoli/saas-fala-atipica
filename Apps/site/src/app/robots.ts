import type { MetadataRoute } from 'next'
import { siteOrigin } from '../publication'

export const dynamic = 'force-static'

export default function robots(): MetadataRoute.Robots {
  const origin = siteOrigin()
  return {
    // O rastreador precisa receber a página para encontrar a diretiva noindex.
    rules: { userAgent: '*', allow: '/' },
    ...(origin && { sitemap: origin + '/sitemap.xml' }),
  }
}
