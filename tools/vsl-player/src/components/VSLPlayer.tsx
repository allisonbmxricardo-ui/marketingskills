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

// Used to satisfy useTracking's non-nullable session param before a real session loads.
// The hook is initialized but no events fire because trackFireRef stays a no-op until replaced.
const EMPTY_SESSION: LeadSession = {
  schemaVersion: 1,
  sessionId: '',
  videoUrl: '',
  savedAt: 0,
  currentTimeSeconds: 0,
  percentageWatched: 0,
  highWaterMarkSeconds: 0,
  hasReachedCheckout: false,
  hasInitiatedCheckout: false,
  hasPurchased: false,
  checkoutOpenedAt: null,
  checkoutAbandonedAt: null,
  firedEvents: {},
  returnCount: 0,
  lastVisitAt: 0,
}

export default function VSLPlayer({ config }: VSLPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const mobile = detectMobile()
  const checkoutSvcRef = useRef<CheckoutService | null>(null)

  // --- Tracking (always called — fix for React Rules of Hooks) ---
  // useTracking is initialized with EMPTY_SESSION; trackFireRef wires it in
  // after the real session is available. Until then, fire() is a no-op.
  const trackFireRef = useRef<(name: string, props?: Record<string, unknown>) => void>(() => {})
  const trackFire = useCallback((name: string, props?: Record<string, unknown>) => {
    trackFireRef.current(name, props)
  }, [])

  // Always call the hook unconditionally; session is replaced once loaded
  const trackingSession = useRef<LeadSession>(EMPTY_SESSION)
  const { fire, resetDedup } = useTracking(config, trackingSession.current)

  // Wire fire into the stable ref so it's available to FSM callbacks
  useEffect(() => {
    trackFireRef.current = fire
  }, [fire])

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

  // --- Persistence ---
  const { updateSession, initSession } = usePersistence(
    config.persistence.storageKey,
    config.persistence.ttlDays,
    config.persistence.saveIntervalSeconds,
    config.videoUrl,
    (session) => {
      if (session) {
        trackingSession.current = session
        send({ type: 'SESSION_LOADED', session })
      } else {
        send({ type: 'SESSION_LOADED', session: null })
      }
    },
  )

  // --- Init session on FRESH_VISITOR ---
  useEffect(() => {
    if (state.matches('FRESH_VISITOR') && !ctx.session) {
      const session = initSession()
      trackingSession.current = session
      send({ type: 'SESSION_LOADED', session })
    }
  }, [state, ctx.session, initSession, send])

  // --- Checkout service ---
  useEffect(() => {
    if (state.matches('CHECKOUT_OPEN') && !checkoutSvcRef.current) {
      checkoutSvcRef.current = new CheckoutService(config.checkout, send as (e: PlayerEvent) => void)
    }
  }, [state, config.checkout, send])

  // --- Video player controls ---
  const isMuted = state.matches('MUTED_AUTOPLAY') || (mobile && config.mobile.startMuted && !state.matches('PLAYING'))
  const { play, pause, seek, unmute, retry } = useVideoPlayer(videoRef, send, isMuted)

  // Pending seek: set when CONTINUE is chosen, consumed on first PLAYING entry
  const pendingSeekRef = useRef<number | null>(null)

  useEffect(() => {
    if (state.matches('PLAYING') && pendingSeekRef.current !== null) {
      seek(pendingSeekRef.current)
      pendingSeekRef.current = null
    }
  }, [state, seek])

  // Autoplay when entering PLAYING or MUTED_AUTOPLAY; pause when entering PAUSED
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

  // --- Seek guard: calculated synchronously to avoid stale-state race ---
  const handleSeekAttempt = useCallback((seconds: number) => {
    const hwm = ctx.session?.highWaterMarkSeconds ?? 0
    const blocked =
      seconds > hwm &&
      seconds >= config.checkout.triggerAtSeconds &&
      !ctx.session?.hasReachedCheckout

    send({ type: 'SEEK_ATTEMPT', targetTime: seconds })
    if (!blocked) seek(seconds)
  }, [send, ctx.session, seek, config.checkout.triggerAtSeconds])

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
              onExpand={() => { /* future: re-expand video */ }}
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
            onContinue={() => {
              const savedTime = ctx.session?.currentTimeSeconds ?? 0
              if (savedTime > 0) pendingSeekRef.current = savedTime
              send({ type: 'CONTINUE' })
            }}
            onRestart={() => {
              if (config.returnExperience.resetEventDeduplication) {
                resetDedup()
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
