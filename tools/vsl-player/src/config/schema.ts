import { z } from 'zod'

const PauseMessageSchema = z.object({
  fromSeconds: z.number().min(0),
  toSeconds: z.number().min(0),
  text: z.string().min(1),
  cta: z.object({
    label: z.string().min(1),
    action: z.enum(['resume', 'goto_checkout', 'custom_url']),
    url: z.string().url().optional(),
  }).optional(),
})

const VSLStageSchema = z.object({
  id: z.enum(['intro', 'pain', 'demo', 'proof', 'offer', 'price', 'checkout', 'closing']),
  label: z.string().min(1),
  fromSeconds: z.number().min(0),
  toSeconds: z.number().min(0),
})

const TrackingAdapterSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('meta_pixel'), pixelId: z.string().min(1) }),
  z.object({ type: z.literal('gtm') }),
  z.object({ type: z.literal('tiktok_pixel'), pixelId: z.string().min(1) }),
  z.object({ type: z.literal('custom'), customFn: z.string().min(1) }),
])

export const VSLConfigSchema = z.object({
  videoUrl: z.string().url(),
  posterUrl: z.string().url().optional(),
  title: z.string().optional(),

  stages: z.array(VSLStageSchema),
  pauseMessages: z.array(PauseMessageSchema),

  checkout: z.object({
    triggerAtSeconds: z.number().min(0),
    mode: z.enum(['iframe', 'redirect', 'embed_url']),
    url: z.string().min(1),
    iframeOptions: z.object({
      allowedOrigins: z.array(z.string()),
    }).optional(),
    abandonmentDetection: z.object({
      enabled: z.boolean(),
      gracePeriodSeconds: z.number().min(0).default(30),
    }),
    purchaseConfirmation: z.object({
      method: z.enum(['postMessage', 'url_param', 'webhook_poll']),
      successParam: z.string().optional(),
      successValue: z.string().optional(),
      pollUrl: z.string().url().optional(),
    }).optional(),
    onVideoEndBeforeThreshold: z.enum(['open_checkout', 'show_cta', 'replay']).default('open_checkout'),
  }),

  tracking: z.object({
    adapters: z.array(TrackingAdapterSchema),
    deduplication: z.object({
      scope: z.enum(['session', 'lead']),
      events: z.array(z.string()),
    }),
  }),

  returnExperience: z.object({
    options: z.object({
      continueLabel: z.string().default('Continuar de onde parei'),
      restartLabel: z.string().default('Assistir do zero'),
      checkoutLabel: z.string().default('Ir direto para o checkout'),
    }),
    resetEventDeduplication: z.boolean().default(false),
  }),

  mobile: z.object({
    startMuted: z.boolean().default(true),
    showUnmuteButton: z.boolean().default(true),
    checkoutLayout: z.enum(['fullscreen', 'overlay', 'push_down']).default('fullscreen'),
  }),

  desktop: z.object({
    checkoutLayout: z.enum(['side_by_side', 'overlay', 'minimize_video']).default('minimize_video'),
  }),

  animation: z.object({
    minimizeTransitionMs: z.number().min(0).default(600),
    overlayFadeMs: z.number().min(0).default(300),
    checkoutSlideMs: z.number().min(0).default(500),
  }),

  persistence: z.object({
    storageKey: z.string().min(1),
    saveIntervalSeconds: z.number().min(1).default(5),
    ttlDays: z.number().min(1).default(30),
  }),

  debug: z.boolean().default(false),
})

export type VSLConfig = z.infer<typeof VSLConfigSchema>
export type PauseMessage = z.infer<typeof PauseMessageSchema>
export type VSLStage = z.infer<typeof VSLStageSchema>
export type TrackingAdapter = z.infer<typeof TrackingAdapterSchema>
