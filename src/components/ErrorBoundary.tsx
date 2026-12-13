import { Component, type ReactNode } from 'react'
import { ErroAppView } from '../pages/ErroApp'

/** Último recurso: um erro fora dos ecrãs (login, fornecedores de dados) mostra "Algo correu mal". */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.error('Erro na app', error)
  }

  render() {
    return this.state.failed ? <ErroAppView /> : this.props.children
  }
}
