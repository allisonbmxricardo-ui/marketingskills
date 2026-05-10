import styles from './MinimizedPlayer.module.css'

interface MinimizedPlayerProps {
  isMobile: boolean
  isMuted: boolean
  onUnmute: () => void
  onExpand: () => void
}

export default function MinimizedPlayer({
  isMobile,
  isMuted,
  onUnmute,
  onExpand,
}: MinimizedPlayerProps) {
  return (
    <div
      className={`${styles.wrapper} ${isMobile ? styles.mobile : styles.desktop}`}
      role="complementary"
      aria-label="Vídeo em miniatura"
    >
      <div className={styles.controls}>
        {isMuted && (
          <button className={styles.btn} onClick={onUnmute} aria-label="Ativar som">
            <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14" aria-hidden="true">
              <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z" />
            </svg>
          </button>
        )}
        <button className={styles.btn} onClick={onExpand} aria-label="Expandir vídeo">
          <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14" aria-hidden="true">
            <path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z" />
          </svg>
        </button>
      </div>
    </div>
  )
}
