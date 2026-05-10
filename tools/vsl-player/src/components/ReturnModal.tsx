import { useEffect, useRef } from 'react'
import type { VSLConfig } from '../config/schema'
import styles from './ReturnModal.module.css'

interface ReturnModalProps {
  showCheckoutOption: boolean
  options: VSLConfig['returnExperience']['options']
  onContinue: () => void
  onRestart: () => void
  onGotoCheckout: () => void
}

export default function ReturnModal({
  showCheckoutOption,
  options,
  onContinue,
  onRestart,
  onGotoCheckout,
}: ReturnModalProps) {
  const firstBtnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    firstBtnRef.current?.focus()
  }, [])

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onContinue()
  }

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="return-modal-title"
      onKeyDown={handleKey}
    >
      <div className={styles.modal}>
        <h2 id="return-modal-title" className={styles.title}>
          Bem-vindo de volta!
        </h2>
        <p className={styles.subtitle}>Como você quer continuar?</p>

        <div className={styles.options}>
          <button
            ref={firstBtnRef}
            className={`${styles.option} ${styles.primary}`}
            onClick={onContinue}
          >
            <span className={styles.optionIcon} aria-hidden="true">▶</span>
            {options.continueLabel}
          </button>

          {showCheckoutOption && (
            <button
              className={`${styles.option} ${styles.checkout}`}
              onClick={onGotoCheckout}
            >
              <span className={styles.optionIcon} aria-hidden="true">🛒</span>
              {options.checkoutLabel}
            </button>
          )}

          <button
            className={`${styles.option} ${styles.secondary}`}
            onClick={onRestart}
          >
            <span className={styles.optionIcon} aria-hidden="true">↺</span>
            {options.restartLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
