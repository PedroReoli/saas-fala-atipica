import { Component, Suspense, type ReactNode } from 'react'

export class SectionBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (this.state.failed) return (
      <div role="alert">
        <p>Não foi possível abrir esta área. Confira a conexão. Recarregar descarta edições não salvas.</p>
        <button type="button" onClick={() => location.reload()}>Recarregar aplicativo</button>
      </div>
    )
    return <Suspense fallback={<p role="status">Abrindo área…</p>}>{this.props.children}</Suspense>
  }
}
