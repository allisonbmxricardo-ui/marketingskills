import type { VSLConfig } from '../config/schema'
import type { PlayerEvent } from '../state/types'

type Dispatch = (event: PlayerEvent) => void

export class CheckoutService {
  private config: VSLConfig['checkout']
  private dispatch: Dispatch
  private abandonmentTimer: ReturnType<typeof setTimeout> | null = null
  private messageCleanup: (() => void) | null = null
  private visibilityCleanup: (() => void) | null = null

  constructor(config: VSLConfig['checkout'], dispatch: Dispatch) {
    this.config = config
    this.dispatch = dispatch
  }

  open(): void {
    if (this.config.purchaseConfirmation?.method === 'url_param') {
      this.checkUrlParam()
    }
    if (this.config.purchaseConfirmation?.method === 'postMessage') {
      this.messageCleanup = this.listenForPostMessage()
    }
    if (this.config.abandonmentDetection.enabled) {
      this.visibilityCleanup = this.listenForAbandonment()
    }
  }

  close(): void {
    this.cleanup()
  }

  private checkUrlParam(): void {
    const param = this.config.purchaseConfirmation?.successParam ?? 'purchase'
    const value = this.config.purchaseConfirmation?.successValue ?? 'complete'
    const url = new URL(window.location.href)
    if (url.searchParams.get(param) === value) {
      this.dispatch({ type: 'PURCHASE_CONFIRMED' })
      // clean URL
      url.searchParams.delete(param)
      window.history.replaceState({}, '', url.toString())
    }
  }

  private listenForPostMessage(): () => void {
    const allowed = this.config.iframeOptions?.allowedOrigins ?? []

    const handler = (event: MessageEvent) => {
      if (allowed.length > 0 && !allowed.includes(event.origin)) return
      const data = event.data as Record<string, unknown>
      if (data?.type === 'purchase_complete' || data?.event === 'purchase_complete') {
        this.dispatch({ type: 'PURCHASE_CONFIRMED' })
      }
    }

    window.addEventListener('message', handler)
    return () => window.removeEventListener('message', handler)
  }

  private listenForAbandonment(): () => void {
    const grace = this.config.abandonmentDetection.gracePeriodSeconds * 1000

    const onHidden = () => {
      if (this.abandonmentTimer) return
      this.abandonmentTimer = setTimeout(() => {
        this.dispatch({ type: 'ABANDONMENT_TIMEOUT' })
      }, grace)
    }

    const onVisible = () => {
      if (this.abandonmentTimer) {
        clearTimeout(this.abandonmentTimer)
        this.abandonmentTimer = null
      }
    }

    const onVisibilityChange = () => {
      if (document.hidden) onHidden()
      else onVisible()
    }

    const onPageHide = () => onHidden()

    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('pagehide', onPageHide)

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('pagehide', onPageHide)
      if (this.abandonmentTimer) {
        clearTimeout(this.abandonmentTimer)
        this.abandonmentTimer = null
      }
    }
  }

  private cleanup(): void {
    this.messageCleanup?.()
    this.messageCleanup = null
    this.visibilityCleanup?.()
    this.visibilityCleanup = null
    if (this.abandonmentTimer) {
      clearTimeout(this.abandonmentTimer)
      this.abandonmentTimer = null
    }
  }
}
