import type { Metadata } from 'next'

export const publicPaths = ['/', '/aplicacoes/', '/sobre/', '/parcerias/', '/profissionais/', '/patrocinio/', '/privacidade/', '/apresentacoes/projeto/', '/apresentacoes/familias/', '/apresentacoes/instituicoes/', '/apresentacoes/psicologos/', '/ciencia/', '/jogos/', '/pesquisa/', '/confianca/', '/colaboradores/'] as const

// A origem aprovada é informada no build. Nunca inferir o domínio do host de teste.
export function siteOrigin(): string | undefined {
  const raw = process.env.FALA_SITE_ORIGIN?.trim()
  if (!raw || !/^https:\/\/[^/?#@\\\s]+\/?$/i.test(raw)) return
  try {
    const url = new URL(raw)
    if (url.hostname && url.pathname === '/') return url.origin
  } catch {
    return
  }
}

export function metadata(
  path: string,
  title: string,
  description: string,
  indexable = true,
): Metadata {
  const origin = siteOrigin()
  const eligible = indexable && publicPaths.some(route => route === path)
  const canonical = origin && eligible ? origin + path : undefined
  return {
    title,
    description,
    robots: { index: Boolean(canonical), follow: true },
    ...(canonical && { alternates: { canonical } }),
    openGraph: {
      type: 'website',
      siteName: 'FalaAtípica',
      locale: 'pt_BR',
      title,
      description,
      ...(canonical && { url: canonical }),
    },
  }
}
