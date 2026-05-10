import { createMachine, assign } from 'xstate'
import type { PlayerContext, PlayerEvent, LeadSession } from './types'
import { calcPercentage } from '../utils/time'

const INITIAL_CONTEXT: PlayerContext = {
  session: null,
  currentTime: 0,
  duration: 0,
  isBuffering: false,
  autoplayBlocked: false,
  isMobile: false,
  videoDuration: 0,
  videoError: null,
  checkoutLoadError: false,
  seekBlocked: false,
}

export function createPlayerMachine(
  checkoutTriggerSeconds: number,
  isMobile: boolean,
  onCheckoutOpen: () => void,
  onCheckoutAbandoned: () => void,
  onPurchaseComplete: () => void,
  onSessionUpdate: (partial: Partial<LeadSession>) => void,
) {
  return createMachine(
    {
      id: 'vslPlayer',
      initial: 'INITIAL',
      context: { ...INITIAL_CONTEXT, isMobile } as PlayerContext,
      types: {
        context: {} as PlayerContext,
        events: {} as PlayerEvent,
      },

      states: {
        INITIAL: {
          on: {
            SESSION_LOADED: [
              {
                guard: ({ event }) => event.session !== null,
                target: 'RETURN_VISITOR',
                actions: assign({ session: ({ event }) => event.session }),
              },
              {
                target: 'FRESH_VISITOR',
              },
            ],
          },
        },

        FRESH_VISITOR: {
          on: {
            AUTOPLAY_ALLOWED: { target: 'PLAYING' },
            AUTOPLAY_BLOCKED: {
              target: 'MUTED_AUTOPLAY',
              actions: assign({ autoplayBlocked: true }),
            },
          },
        },

        MUTED_AUTOPLAY: {
          on: {
            UNMUTE: { target: 'PLAYING', actions: assign({ autoplayBlocked: false }) },
            TICK: { actions: 'updateProgress' },
            VIDEO_LOADED: { actions: assign({ duration: ({ event }) => event.duration }) },
            // Video ended before checkout timestamp → trigger checkout flow
            VIDEO_ENDED: { target: 'CHECKOUT_TRIGGERED' },
          },
        },

        RETURN_VISITOR: {
          always: { target: 'OPTIONS_MODAL' },
        },

        OPTIONS_MODAL: {
          on: {
            CONTINUE: {
              target: 'PLAYING',
              actions: 'applyReturnContinue',
            },
            RESTART: {
              target: 'PLAYING',
              actions: 'applyReturnRestart',
            },
            GOTO_CHECKOUT: {
              target: 'CHECKOUT_OPEN',
              actions: 'applyGotoCheckout',
            },
          },
        },

        PLAYING: {
          on: {
            PAUSE: { target: 'PAUSED' },
            TICK: [
              {
                guard: ({ context, event }) =>
                  !context.session?.hasReachedCheckout &&
                  event.currentTime >= checkoutTriggerSeconds,
                target: 'CHECKOUT_TRIGGERED',
                actions: 'updateProgress',
              },
              { actions: 'updateProgress' },
            ],
            SEEK_ATTEMPT: { actions: 'handleSeekAttempt' },
            // Allow CTA on pause overlay to manually trigger checkout
            CHECKOUT_THRESHOLD_REACHED: { target: 'CHECKOUT_TRIGGERED' },
            VIDEO_LOADED: { actions: assign({ duration: ({ event }) => event.duration }) },
            VIDEO_STALLED: { actions: assign({ isBuffering: true }) },
            VIDEO_RESUMED: { actions: assign({ isBuffering: false }) },
            // Video ended before reaching checkout timestamp → open checkout
            VIDEO_ENDED: { target: 'CHECKOUT_TRIGGERED' },
            VIDEO_ERROR: {
              target: 'VIDEO_ERROR',
              actions: assign({ videoError: ({ event }) => event.message }),
            },
          },
        },

        PAUSED: {
          on: {
            PLAY: { target: 'PLAYING' },
            TICK: { actions: 'updateProgress' },
            // Allow CTA on pause overlay to manually trigger checkout
            CHECKOUT_THRESHOLD_REACHED: { target: 'CHECKOUT_TRIGGERED' },
            VIDEO_ERROR: {
              target: 'VIDEO_ERROR',
              actions: assign({ videoError: ({ event }) => event.message }),
            },
          },
        },

        CHECKOUT_TRIGGERED: {
          always: {
            target: 'CHECKOUT_OPEN',
            actions: 'openCheckout',
          },
        },

        CHECKOUT_OPEN: {
          entry: 'onCheckoutOpenEntry',
          on: {
            PURCHASE_CONFIRMED: {
              target: 'PURCHASE_COMPLETE',
              actions: 'onPurchaseConfirmed',
            },
            ABANDONMENT_TIMEOUT: {
              target: 'ABANDONMENT_DETECTED',
              actions: 'onAbandonmentDetected',
            },
            CHECKOUT_LOAD_ERROR: {
              actions: assign({ checkoutLoadError: true }),
            },
            CHECKOUT_LOAD_OK: {
              actions: assign({ checkoutLoadError: false }),
            },
          },
        },

        ABANDONMENT_DETECTED: {
          always: { target: 'CHECKOUT_OPEN' },
          exit: 'notifyAbandonment',
        },

        PURCHASE_COMPLETE: {
          type: 'final',
          entry: 'notifyPurchaseComplete',
        },

        VIDEO_ERROR: {
          on: {
            VIDEO_RETRY: {
              target: 'FRESH_VISITOR',
              actions: assign({ videoError: null }),
            },
          },
        },
      },
    },
    {
      actions: {
        updateProgress: assign(({ context, event }) => {
          if (event.type !== 'TICK') return {}
          const { currentTime, duration } = event
          const pct = calcPercentage(currentTime, duration)
          const hwm = Math.max(context.session?.highWaterMarkSeconds ?? 0, currentTime)

          onSessionUpdate({
            currentTimeSeconds: currentTime,
            percentageWatched: pct,
            highWaterMarkSeconds: hwm,
          })

          return {
            currentTime,
            duration,
            isBuffering: false,
            session: context.session
              ? { ...context.session, currentTimeSeconds: currentTime, percentageWatched: pct, highWaterMarkSeconds: hwm }
              : context.session,
          }
        }),

        handleSeekAttempt: assign(({ context, event }) => {
          if (event.type !== 'SEEK_ATTEMPT') return {}
          const { targetTime } = event
          const hwm = context.session?.highWaterMarkSeconds ?? 0
          const blocked =
            targetTime > hwm &&
            targetTime >= checkoutTriggerSeconds &&
            !context.session?.hasReachedCheckout

          return { seekBlocked: blocked }
        }),

        openCheckout: assign(({ context }) => {
          onSessionUpdate({
            hasReachedCheckout: true,
            hasInitiatedCheckout: true,
            checkoutOpenedAt: Date.now(),
          })
          onCheckoutOpen()
          return {
            seekBlocked: false, // user reached checkout — seek guard lifts
            session: context.session
              ? { ...context.session, hasReachedCheckout: true, hasInitiatedCheckout: true }
              : context.session,
          }
        }),

        onCheckoutOpenEntry: assign(({ context }) => ({
          session: context.session
            ? { ...context.session, hasReachedCheckout: true }
            : context.session,
        })),

        applyReturnContinue: assign(({ context }) => ({
          currentTime: context.session?.currentTimeSeconds ?? 0,
        })),

        applyReturnRestart: assign(({ context }) => {
          onSessionUpdate({
            currentTimeSeconds: 0,
            percentageWatched: 0,
            highWaterMarkSeconds: 0,
            hasReachedCheckout: false,
            hasInitiatedCheckout: false,
            checkoutOpenedAt: null,
            checkoutAbandonedAt: null,
          })
          return {
            currentTime: 0,
            seekBlocked: false, // hwm resets to 0 — seek guard resets too
            session: context.session
              ? { ...context.session, currentTimeSeconds: 0, percentageWatched: 0, highWaterMarkSeconds: 0, hasReachedCheckout: false, hasInitiatedCheckout: false }
              : context.session,
          }
        }),

        applyGotoCheckout: assign(({ context }) => {
          onCheckoutOpen()
          return {
            seekBlocked: false, // going directly to checkout — guard lifts
            session: context.session
              ? { ...context.session, hasReachedCheckout: true }
              : context.session,
          }
        }),

        handleVideoEnded: assign(({ context }) => {
          if (!context.session?.hasReachedCheckout) {
            onCheckoutOpen()
          }
          return {}
        }),

        onAbandonmentDetected: assign(({ context }) => {
          const now = Date.now()
          onSessionUpdate({ checkoutAbandonedAt: now })
          onCheckoutAbandoned()
          return {
            session: context.session
              ? { ...context.session, checkoutAbandonedAt: now }
              : context.session,
          }
        }),

        notifyAbandonment: () => {
          // hook for external tracking — handled via onCheckoutAbandoned callback
        },

        notifyPurchaseComplete: assign(({ context }) => {
          onSessionUpdate({ hasPurchased: true })
          onPurchaseComplete()
          return {
            session: context.session
              ? { ...context.session, hasPurchased: true }
              : context.session,
          }
        }),
      },
    }
  )
}
