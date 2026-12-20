import '@fontsource-variable/nunito-sans/index.css'
import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import './globals.css'
import './mobile.css'
import { MobileNav } from '@/Mobile'
import { ArrowUpRight } from 'lucide-react'

const email = 'pedrosousa2160@gmail.com'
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
            <Link href="/parcerias/" className="partner-shortcut">
              Parcerias <ArrowUpRight size={17} />
            </Link>
            <nav aria-label="Principal">
              <Link href="/aplicacoes/">Aplicativos</Link>
              <Link href="/sobre/">Sobre</Link>
              <Link href="/parcerias/">Parcerias</Link>
            </nav>
            <a className="button quiet" href="#contato">
              Contato
            </a>
          </div>
        </header>
        <main id="conteudo">
          {children}
          <section id="contato" className="contact section">
            <div className="wrap split">
              <div>
                <h2>Quer conhecer o projeto?</h2>
                <p>
                  Conte se você é familiar, profissional ou representa uma instituição. Para o primeiro
                  contato, basta dizer o que gostaria de conhecer. Evite enviar dados de crianças ou
                  informações de saúde.
                </p>
              </div>
              <div className="address">
                <a className="button" href={'mailto:' + email + '?subject=Conhecer%20o%20FalaAt%C3%ADpica'}>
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
              <Link href="/#privacidade">Privacidade</Link>
              <Link href="/#duvidas">Dúvidas</Link>
              <Link href="/parcerias/">Parcerias</Link>
            </nav>
          </div>
        </footer>
        <MobileNav />
      </body>
    </html>
  )
}
