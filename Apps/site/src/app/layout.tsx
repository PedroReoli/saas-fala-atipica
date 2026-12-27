import '@fontsource-variable/nunito-sans/index.css'
import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import './globals.css'
import './mobile.css'
import './project.css'
import './research.css'
import './presentations.css'
import { MobileNav } from '@/Mobile'
import { ArrowUpRight } from 'lucide-react'
import { contact, email } from '@/contact'

function Brand() {
  return (
    <Link href="/" className="brand">
      <Image src="/images/logos/falaatipica-logo.png" alt="" width={45} height={45} priority />
      FalaAtípica
    </Link>
  )
}
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <a className="skip" href="#conteudo">
          Ir para o conteúdo
        </a>
        <header>
          <div className="wrap bar">
            <Brand />
            <Link href="/profissionais/" className="partner-shortcut">
              Licença PRO <ArrowUpRight size={17} />
            </Link>
            <nav aria-label="Principal">
              <Link href="/aplicacoes/">Aplicativos</Link>
              <Link href="/sobre/">Projeto</Link>
              <Link href="/ciencia/">Ciência</Link>
              <Link href="/#apresentacoes">Slides</Link>
              <Link href="/parcerias/">Parcerias</Link>
              <Link href="/patrocinio/">Patrocínio</Link>
            </nav>
            <a className="button quiet" href="/profissionais/">
              Licença PRO
            </a>
          </div>
        </header>
        <main id="conteudo">
          {children}
          <section id="contato" className="contact section">
            <div className="wrap split">
              <div>
                <h2>Fale com Pedro Lucas</h2>
                <p>
                  Quer conhecer o PRO, propor uma parceria ou tirar uma dúvida sobre o convite da sua família? Evite enviar dados de crianças ou
                  informações de saúde.
                </p>
              </div>
              <div className="address">
                <a className="button" href={contact('info')}>
                  Abrir meu e-mail <span aria-hidden="true">↗</span>
                </a>
                <span>{email}</span>
                <small>Você revisa e envia a mensagem no seu aplicativo.</small>
              </div>
            </div>
          </section>
        </main>
        <footer>
          <div className="wrap bar">
            <Brand />
            <nav aria-label="Rodapé">
              <Link href="/#apresentacoes">Apresentações</Link>
              <Link href="/privacidade/">Privacidade</Link>
              <Link href="/#duvidas">Dúvidas</Link>
              <Link href="/parcerias/">Parcerias</Link>
              <Link href="/patrocinio/">Patrocínio</Link>
            </nav>
          </div>
          <nav className="wrap research-links" aria-label="Conheça as bases do projeto">
            <Link href="/ciencia/">Base científica</Link>
            <Link href="/jogos/">Guia dos jogos</Link>
            <Link href="/pesquisa/">Pesquisa e TCC</Link>
            <Link href="/confianca/">Dados e acesso</Link>
            <Link href="/colaboradores/">Colaborar</Link>
          </nav>
        </footer>
        <MobileNav />
      </body>
    </html>
  )
}
