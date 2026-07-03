import type { PauseMessage } from '../config/schema'
import styles from './PauseOverlay.module.css'

interface PauseOverlayProps {
  message: PauseMessage | null
  onResume: () => void
  onGotoCheckout: () => void
}

export default function PauseOverlay({ message, onResume, onGotoCheckout }: PauseOverlayProps) {
  if (!message) return null

  const handleCta = () => {
    if (!message.cta) { onResume(); return }
    if (message.cta.action === 'resume') onResume()
    else if (message.cta.action === 'goto_checkout') onGotoCheckout()
    else if (message.cta.action === 'custom_url' && message.cta.url) {
      window.open(message.cta.url, '_blank', 'noopener,noreferrer')
    }
  }

  return (
    <div className={styles.overlay} role="dialog" aria-modal="false" aria-label="Mensagem de pausa">
      <div className={styles.card}>
        <p className={styles.text}>{message.text}</p>
        <div className={styles.actions}>
          <button className={styles.ctaBtn} onClick={handleCta} autoFocus>
            {message.cta?.label ?? 'Continuar assistindo'}
          </button>
          {message.cta?.action !== 'resume' && (
            <button className={styles.resumeBtn} onClick={onResume}>
              Continuar assistindo
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
