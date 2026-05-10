import { useEffect, useRef, useState } from 'react'
import type { VSLConfig } from '../config/schema'
import styles from './CheckoutPanel.module.css'

interface CheckoutPanelProps {
  config: VSLConfig['checkout']
  onLoadError: () => void
  onLoadOk: () => void
}

const LOAD_TIMEOUT_MS = 10_000

export default function CheckoutPanel({ config, onLoadError, onLoadOk }: CheckoutPanelProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [timedOut, setTimedOut] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (config.mode !== 'iframe') return

    timerRef.current = setTimeout(() => {
      if (!loaded) {
        setTimedOut(true)
        onLoadError()
      }
    }, LOAD_TIMEOUT_MS)

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [config.mode, loaded, onLoadError])

  const handleIframeLoad = () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    setLoaded(true)
    setTimedOut(false)
    onLoadOk()
  }

  if (config.mode === 'redirect') {
    window.location.href = config.url
    return null
  }

  if (timedOut) {
    return (
      <div className={styles.errorState} role="alert">
        <p className={styles.errorText}>
          Problema ao carregar o checkout. Tente recarregar ou acesse diretamente:
        </p>
        <a
          href={config.url}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.directLink}
        >
          Abrir checkout em nova aba
        </a>
        <button
          className={styles.retryBtn}
          onClick={() => { setTimedOut(false); setLoaded(false) }}
        >
          Tentar novamente
        </button>
      </div>
    )
  }

  return (
    <div className={styles.panel}>
      {!loaded && (
        <div className={styles.loading} aria-live="polite" aria-busy="true">
          <span className={styles.spinner} aria-hidden="true" />
          <span>Carregando checkout…</span>
        </div>
      )}
      <iframe
        ref={iframeRef}
        src={config.url}
        className={styles.iframe}
        onLoad={handleIframeLoad}
        title="Checkout"
        allow="payment"
        style={{ opacity: loaded ? 1 : 0 }}
      />
    </div>
  )
}
