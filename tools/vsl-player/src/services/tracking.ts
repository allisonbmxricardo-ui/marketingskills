import type { TrackingAdapter } from '../config/schema'
import type { DeduplicationService } from './deduplication'

type TrackingProperties = Record<string, unknown>

declare global {
  interface Window {
    fbq?: (action: string, event: string, properties?: TrackingProperties) => void
    dataLayer?: TrackingProperties[]
    ttq?: { track: (event: string, properties?: TrackingProperties) => void }
    __VSL_CONFIG__?: unknown
  }
}

const META_EVENT_MAP: Record<string, string> = {
  checkout_initiated: 'InitiateCheckout',
  purchase_completed: 'Purchase',
  video_started: 'ViewContent',
}

export class TrackingService {
  private adapters: TrackingAdapter[]
  private dedup: DeduplicationService

  constructor(adapters: TrackingAdapter[], dedup: DeduplicationService) {
    this.adapters = adapters
    this.dedup = dedup
  }

  fire(eventName: string, properties?: TrackingProperties): void {
    if (!this.dedup.shouldFire(eventName)) return

    this.dedup.markFired(eventName)

    for (const adapter of this.adapters) {
      try {
        this.dispatch(adapter, eventName, properties ?? {})
      } catch {
        // never let tracking errors crash the player
      }
    }
  }

  private dispatch(adapter: TrackingAdapter, eventName: string, props: TrackingProperties): void {
    switch (adapter.type) {
      case 'meta_pixel':
        if (typeof window.fbq === 'function') {
          const metaEvent = META_EVENT_MAP[eventName] ?? eventName
          window.fbq('track', metaEvent, props)
        }
        break

      case 'gtm':
        if (Array.isArray(window.dataLayer)) {
          window.dataLayer.push({ event: eventName, ...props })
        }
        break

      case 'tiktok_pixel':
        if (window.ttq && typeof window.ttq.track === 'function') {
          const ttEvent = META_EVENT_MAP[eventName] ?? eventName
          window.ttq.track(ttEvent, props)
        }
        break

      case 'custom': {
        if (adapter.customFn) {
          const fn = (window as unknown as Record<string, unknown>)[adapter.customFn]
          if (typeof fn === 'function') {
            ;(fn as (...args: unknown[]) => void)(eventName, props)
          }
        }
        break
      }
    }
  }
}
