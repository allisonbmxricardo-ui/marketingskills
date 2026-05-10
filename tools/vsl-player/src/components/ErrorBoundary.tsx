import { Component, type ReactNode } from 'react'
import styles from './ErrorBoundary.module.css'

interface Props { children: ReactNode; onRetry?: () => void }
interface State { hasError: boolean; message: string }

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error: unknown): State {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Erro inesperado',
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <div className={styles.wrap} role="alert">
        <p className={styles.msg}>Algo deu errado. Por favor, recarregue a página.</p>
        {this.props.onRetry && (
          <button
            className={styles.retry}
            onClick={() => { this.setState({ hasError: false, message: '' }); this.props.onRetry?.() }}
          >
            Tentar novamente
          </button>
        )}
      </div>
    )
  }
}
