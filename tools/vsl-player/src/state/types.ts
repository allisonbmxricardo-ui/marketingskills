export type TopLevelState =
  | 'INITIAL'
  | 'FRESH_VISITOR'
  | 'MUTED_AUTOPLAY'
  | 'RETURN_VISITOR'
  | 'OPTIONS_MODAL'
  | 'PLAYING'
  | 'PAUSED'
  | 'CHECKOUT_TRIGGERED'
  | 'CHECKOUT_OPEN'
  | 'ABANDONMENT_DETECTED'
  | 'PURCHASE_COMPLETE'
  | 'VIDEO_ERROR'

export type VideoSubState =
  | 'VIDEO_IDLE'
  | 'VIDEO_LOADING'
  | 'VIDEO_READY'
  | 'VIDEO_PLAYING'
  | 'VIDEO_PAUSED'
  | 'VIDEO_STALLED'
  | 'VIDEO_ENDED'
  | 'VIDEO_ERROR'

export interface LeadSession {
  schemaVersion: number
  sessionId: string
  videoUrl: string
  savedAt: number

  currentTimeSeconds: number
  percentageWatched: number
  highWaterMarkSeconds: number

  hasReachedCheckout: boolean
  hasInitiatedCheckout: boolean
  hasPurchased: boolean

  checkoutOpenedAt: number | null
  checkoutAbandonedAt: number | null

  firedEvents: Record<string, number>

  returnCount: number
  lastVisitAt: number
}

export interface PlayerContext {
  session: LeadSession | null
  currentTime: number
  duration: number
  isBuffering: boolean
  autoplayBlocked: boolean
  isMobile: boolean
  videoDuration: number
  videoError: string | null
  checkoutLoadError: boolean
  seekBlocked: boolean
}

export type PlayerEvent =
  | { type: 'SESSION_LOADED'; session: LeadSession | null }
  | { type: 'AUTOPLAY_ALLOWED' }
  | { type: 'AUTOPLAY_BLOCKED' }
  | { type: 'PLAY' }
  | { type: 'PAUSE' }
  | { type: 'UNMUTE' }
  | { type: 'TICK'; currentTime: number; duration: number }
  | { type: 'SEEK_ATTEMPT'; targetTime: number }
  | { type: 'VIDEO_LOADED'; duration: number }
  | { type: 'VIDEO_STALLED' }
  | { type: 'VIDEO_RESUMED' }
  | { type: 'VIDEO_ENDED' }
  | { type: 'VIDEO_ERROR'; message: string }
  | { type: 'VIDEO_RETRY' }
  | { type: 'CHECKOUT_THRESHOLD_REACHED' }
  | { type: 'CHECKOUT_LOAD_ERROR' }
  | { type: 'CHECKOUT_LOAD_OK' }
  | { type: 'PURCHASE_CONFIRMED' }
  | { type: 'CONTINUE' }
  | { type: 'RESTART' }
  | { type: 'GOTO_CHECKOUT' }
  | { type: 'ABANDONMENT_TIMEOUT' }

export type ReturnOption = 'continue' | 'restart' | 'goto_checkout'
