import { useRef, useEffect, useCallback, useMemo } from 'react'
import { useMachine } from '@xstate/react'

import type { VSLConfig } from '../config/schema'
import type { LeadSession, PlayerEvent } from '../state/types'
import { createPlayerMachine } from '../state/machine'
import { selectActivePauseMessage, selectShowCheckoutOption } from '../state/selectors'

import { useVideoPlayer } from '../hooks/useVideoPlayer'
import { usePersistence } from '../hooks/usePersistence'
import { useTracking } from '../hooks/useTracking'
import { CheckoutService } from '../services/checkout'
import { isMobile as detectMobile } from '../utils/browser'

import VideoElement from './VideoElement'
import PlayerControls from './PlayerControls'
import PauseOverlay from './PauseOverlay'
import AutoplayGate from './AutoplayGate'
import CheckoutPanel from './CheckoutPanel'
import MinimizedPlayer from './MinimizedPlayer'
import ReturnModal from './ReturnModal'
import ErrorBoundary from './ErrorBoundary'

import styles from './VSLPlayer.module.css'

interface VSLPlayerProps {
  config: VSLConfig
}

export default function VSLPlayer({ config }: VSLPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const mobile = detectMobile()
  const checkoutSvcRef = useRef<CheckoutService | null>(null)
  const sessionRef = useRef<LeadSession | null>(null)

  // --- Persistence ---
  const { updateSession, initSession } = usePersistence(
    config.persistence.storageKey,
    config.persistence.ttlDays,
    config.persistence.saveIntervalSeconds,
    config.videoUrl,
    (session) => {
      sessionRef.current = session
      send({ type: 'SESSION_LOADED', session })
    },
  )

  // --- FSM ---
  const machine = useMemo(() => createPlayerMachine(
    config.checkout.triggerAtSeconds,
    mobile,
    () => {
      trackFire('checkout_initiated')
      checkoutSvcRef.current?.open()
    },
    () => {
      trackFire('checkout_abandoned')
      updateSession({ checkoutAbandonedAt: Date.now() })
    },
    () => {
      trackFire('purchase_completed')
      updateSession({ hasPurchased: true })
    },
    updateSession,
  ), []) // eslint-disable-line react-hooks/exhaustive-deps

  const [state, send] = useMachine(machine)
  const ctx = state.context

  // Placeholder until tracking hook is set up below — will be replaced
  const trackFireRef = useRef<(name: string, props?: Record<string, unknown>) => void>(() => {})
  const trackFire = useCallback((name: string, props?: Record<string, unknown>) => {
    trackFireRef.current(name, props)
  }, [])

  // --- Init session on FRESH_VISITOR ---
  useEffect(() => {
    if (state.matches('FRESH_VISITOR') && !ctx.session) {
      const session = initSession()
      sessionRef.current = session
      send({ type: 'SESSION_LOADED', session })
    }
  }, [state, ctx.session, initSession, send])

  // --- Tracking (needs session) ---
  const tracking = ctx.session
    ? // eslint-disable-next-line react-hooks/rules-of-hooks
      useTracking(config, ctx.session)
    : null

  useEffect(() => {
    if (tracking) trackFireRef.current = tracking.fire
  }, [tracking])

  // --- Checkout service ---
  useEffect(() => {
    if (state.matches('CHECKOUT_OPEN') && !checkoutSvcRef.current) {
      const svc = new CheckoutService(config.checkout, send as (e: PlayerEvent) => void)
      checkoutSvcRef.current = svc
    }
  }, [state, config.checkout, send])

  // --- Video player controls ---
  const isMuted = state.matches('MUTED_AUTOPLAY') || (mobile && config.mobile.startMuted && !state.matches('PLAYING'))
  const { play, pause, seek, unmute, retry } = useVideoPlayer(videoRef, send, isMuted)

  // Seek when CONTINUE is dispatched
  useEffect(() => {
    if (state.matches('PLAYING') && ctx.currentTime === 0 && ctx.session && ctx.session.currentTimeSeconds > 0) {
      // returning user chose continue — seek to saved time
      seek(ctx.session.currentTimeSeconds)
    }
  }, [state, ctx.currentTime, ctx.session, seek])

  // Autoplay when player starts
  useEffect(() => {
    if (state.matches('PLAYING') || state.matches('MUTED_AUTOPLAY')) {
      play()
    }
    if (state.matches('PAUSED')) {
      pause()
    }
  }, [state.value, play, pause]) // eslint-disable-line react-hooks/exhaustive-deps

  // Fire video_started once
  const videoStartedRef = useRef(false)
  useEffect(() => {
    if (state.matches('PLAYING') && !videoStartedRef.current) {
      videoStartedRef.current = true
      trackFire('video_started')
    }
  }, [state, trackFire])

  // --- Seek guard ---
  const handleSeekAttempt = useCallback((seconds: number) => {
    send({ type: 'SEEK_ATTEMPT', targetTime: seconds })
    if (!ctx.seekBlocked) seek(seconds)
  }, [send, ctx.seekBlocked, seek])

  // --- Derived UI state ---
  const isCheckoutOpen = state.matches('CHECKOUT_OPEN') || state.matches('ABANDONMENT_DETECTED') || state.matches('PURCHASE_COMPLETE')
  const showMinimized = isCheckoutOpen
  const isPlaying = state.matches('PLAYING') || state.matches('MUTED_AUTOPLAY')
  const isPaused = state.matches('PAUSED')
  const showOptionsModal = state.matches('OPTIONS_MODAL')
  const showAutoplayGate = state.matches('MUTED_AUTOPLAY')
  const showError = state.matches('VIDEO_ERROR')
  const showSuccess = state.matches('PURCHASE_COMPLETE')
  const pauseMessage = selectActivePauseMessage(ctx, config)
  const showCheckoutOpt = selectShowCheckoutOption(ctx)

  const stateAttr = isCheckoutOpen ? 'checkout-open'
    : isPaused ? 'paused'
    : isPlaying ? 'playing'
    : 'idle'

  // Inject animation values as CSS custom properties
  const cssVars = {
    '--minimize-transition-ms': `${config.animation.minimizeTransitionMs}ms`,
    '--overlay-fade-ms': `${config.animation.overlayFadeMs}ms`,
    '--checkout-slide-ms': `${config.animation.checkoutSlideMs}ms`,
  } as React.CSSProperties

  return (
    <ErrorBoundary>
      <div
        id="vsl-root"
        className={`${styles.root} vsl-root`}
        data-state={stateAttr}
        data-mobile={String(mobile)}
        style={cssVars}
      >
        {/* Video layer */}
        <div className={`${styles.videoContainer} ${showMinimized ? styles.minimized : ''}`}>
          <VideoElement
            ref={videoRef}
            src={config.videoUrl}
            poster={config.posterUrl}
            muted={isMuted}
            autoPlay={false}
          />

          {showAutoplayGate && (
            <AutoplayGate
              posterUrl={config.posterUrl}
              onUnmute={() => { unmute(); send({ type: 'UNMUTE' }) }}
            />
          )}

          {isPaused && !showOptionsModal && (
            <PauseOverlay
              message={pauseMessage}
              onResume={() => { play(); send({ type: 'PLAY' }) }}
              onGotoCheckout={() => send({ type: 'CHECKOUT_THRESHOLD_REACHED' })}
            />
          )}

          {showError && (
            <div className={styles.errorOverlay} role="alert">
              <p className={styles.errorMsg}>
                {ctx.videoError ?? 'Erro ao carregar o vídeo.'}
              </p>
              <button className={styles.retryBtn} onClick={() => { retry(); send({ type: 'VIDEO_RETRY' }) }}>
                Tentar novamente
              </button>
            </div>
          )}

          {!showError && !showAutoplayGate && (
            <PlayerControls
              isPlaying={isPlaying}
              isMuted={isMuted}
              currentTime={ctx.currentTime}
              duration={ctx.duration}
              isBuffering={ctx.isBuffering}
              onPlay={() => { play(); send({ type: 'PLAY' }) }}
              onPause={() => { pause(); send({ type: 'PAUSE' }) }}
              onSeekAttempt={handleSeekAttempt}
              onMute={() => {}}
              onUnmute={() => { unmute(); send({ type: 'UNMUTE' }) }}
              seekBlocked={ctx.seekBlocked}
            />
          )}

          {showMinimized && (
            <MinimizedPlayer
              isMobile={mobile}
              isMuted={isMuted}
              onUnmute={() => { unmute(); send({ type: 'UNMUTE' }) }}
              onExpand={() => { /* could reopen video */ }}
            />
          )}
        </div>

        {/* Checkout layer */}
        {isCheckoutOpen && !showSuccess && (
          <div className={styles.checkoutContainer}>
            <ErrorBoundary>
              <CheckoutPanel
                config={config.checkout}
                onLoadError={() => send({ type: 'CHECKOUT_LOAD_ERROR' })}
                onLoadOk={() => send({ type: 'CHECKOUT_LOAD_OK' })}
              />
            </ErrorBoundary>
          </div>
        )}

        {/* Purchase success */}
        {showSuccess && (
          <div className={styles.successOverlay} role="status">
            <div className={styles.successCard}>
              <div className={styles.successIcon} aria-hidden="true">✓</div>
              <h2 className={styles.successTitle}>Compra realizada!</h2>
              <p className={styles.successMsg}>Obrigado. Você receberá um e-mail de confirmação em breve.</p>
            </div>
          </div>
        )}

        {/* Return modal */}
        {showOptionsModal && (
          <ReturnModal
            showCheckoutOption={showCheckoutOpt}
            options={config.returnExperience.options}
            onContinue={() => send({ type: 'CONTINUE' })}
            onRestart={() => {
              if (config.returnExperience.resetEventDeduplication) {
                tracking?.resetDedup()
              }
              send({ type: 'RESTART' })
              seek(0)
              play()
            }}
            onGotoCheckout={() => send({ type: 'GOTO_CHECKOUT' })}
          />
        )}

        {/* Debug overlay */}
        {config.debug && (
          <div className={styles.debugOverlay}>
            <pre>{JSON.stringify({ state: state.value, ctx: { ...ctx, session: undefined } }, null, 2)}</pre>
          </div>
        )}
      </div>
    </ErrorBoundary>
  )
}
