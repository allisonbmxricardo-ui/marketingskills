---
name: vsl-player
description: When the user wants to build, configure, or deploy a custom VSL (Video Sales Letter) player with conversion tracking, automatic checkout triggering, video minimization, lead state persistence, and personalized return experiences. Use when the user says "VSL player", "video de vendas", "player customizado", "checkout automático no vídeo", "minimizar vídeo no checkout", "remarketing de vídeo", "retorno do lead", "salvar progresso do vídeo". For general video production or AI avatar generation, see the video skill.
---

You are an expert in conversion-focused VSL (Video Sales Letter) player systems. This skill helps build, configure, and deploy the custom VSL player located at `tools/vsl-player/` in this repository.

## What This Player Does

The VSL player is a React + Vite application that:
- Plays video via the HTML5 `<video>` API (no external player libraries)
- Shows dynamic pause messages based on the exact timestamp when the user pauses
- Automatically triggers a checkout experience at a configured video timestamp
- Minimizes the video smoothly when checkout opens, keeping it visible and playing
- Saves lead progress to localStorage and presents personalized return experiences
- Fires tracking events (Meta Pixel, GTM, TikTok Pixel) with deduplication

## Quick Start

```bash
cd tools/vsl-player
npm install
npm run dev       # development server
npm run build     # production build
npm test          # unit tests
```

## Configuring for a New VSL

All behavior is driven by a single config object. Inject it at runtime:

```html
<script>
  window.__VSL_CONFIG__ = {
    videoUrl: "https://cdn.example.com/vsl.mp4",
    posterUrl: "https://cdn.example.com/poster.jpg",
    stages: [
      { id: "intro",    label: "Introdução",   fromSeconds: 0,    toSeconds: 120  },
      { id: "pain",     label: "Dor",          fromSeconds: 120,  toSeconds: 300  },
      { id: "offer",    label: "Oferta",       fromSeconds: 900,  toSeconds: 1100 },
      { id: "price",    label: "Preço",        fromSeconds: 1100, toSeconds: 1300 },
      { id: "checkout", label: "Checkout",     fromSeconds: 1300, toSeconds: 9999 }
    ],
    pauseMessages: [
      {
        fromSeconds: 900,
        toSeconds: 1100,
        text: "Pode acreditar, é muito mais barato do que você está imaginando. Espera mais um pouco.",
        cta: { label: "Ver o preço", action: "resume" }
      }
    ],
    checkout: {
      triggerAtSeconds: 1300,
      mode: "iframe",
      url: "https://pay.example.com/checkout",
      iframeOptions: { allowedOrigins: ["https://pay.example.com"] },
      abandonmentDetection: { enabled: true, gracePeriodSeconds: 30 },
      purchaseConfirmation: { method: "postMessage" },
      onVideoEndBeforeThreshold: "open_checkout"
    },
    tracking: {
      adapters: [
        { type: "meta_pixel", pixelId: "YOUR_PIXEL_ID" },
        { type: "gtm" }
      ],
      deduplication: {
        scope: "lead",
        events: ["checkout_initiated", "purchase_completed"]
      }
    },
    returnExperience: {
      options: {
        continueLabel: "Continuar de onde parei",
        restartLabel: "Assistir do zero",
        checkoutLabel: "Ir direto para o checkout"
      },
      resetEventDeduplication: false
    },
    mobile: { startMuted: true, showUnmuteButton: true, checkoutLayout: "fullscreen" },
    desktop: { checkoutLayout: "minimize_video" },
    animation: { minimizeTransitionMs: 600, overlayFadeMs: 300, checkoutSlideMs: 500 },
    persistence: { storageKey: "meu-produto-vsl", saveIntervalSeconds: 5, ttlDays: 30 },
    debug: false
  };
</script>
<script type="module" src="/dist/assets/index-[hash].js"></script>
```

## Key Config Fields

| Field | Description |
|---|---|
| `videoUrl` | URL of the MP4/HLS video file |
| `stages[].fromSeconds/toSeconds` | Narrative stage boundaries |
| `pauseMessages[].fromSeconds/toSeconds/text` | Message shown when user pauses in this interval |
| `checkout.triggerAtSeconds` | Timestamp (seconds) when checkout auto-opens |
| `checkout.mode` | `iframe` (embedded), `redirect`, or `embed_url` |
| `checkout.iframeOptions.allowedOrigins` | Validated postMessage origins for purchase confirmation |
| `tracking.adapters` | List of pixel/analytics adapters to fire events to |
| `tracking.deduplication.scope` | `lead` = per-device ever, `session` = per browser session |
| `persistence.storageKey` | Unique key per VSL to namespace localStorage data |
| `returnExperience.resetEventDeduplication` | If `true`, restart resets tracking deduplication |

## Tracking Events

Events fired by the player (into already-initialized pixel globals):

| Event | When |
|---|---|
| `video_started` | First play (once per session) |
| `checkout_initiated` | Checkout opens (deduplicated per config) |
| `checkout_abandoned` | User leaves during checkout |
| `purchase_completed` | postMessage/url_param confirmation received |
| `video_completed` | Video ends |
| `return_visitor_arrived` | Page load with existing session |

**Integration:** Load pixel scripts in your page `<head>` before the player script. The player fires into `window.fbq`, `window.dataLayer`, `window.ttq` — it does not load pixels itself.

## Purchase Confirmation Methods

- **`postMessage`**: Checkout iframe sends `{ type: 'purchase_complete' }` to parent window
- **`url_param`**: After payment, redirect to the VSL page with `?purchase=complete` (or configured param)
- **`webhook_poll`**: Player polls a configured URL every 5s after checkout opens

## Return User Experience

On return visit, the player reads localStorage and shows a modal:
- If lead **reached checkout**: 3 options (continue / watch from zero / go to checkout)
- If lead **did not reach checkout**: 2 options (continue / watch from zero)

## Seek Guard

Users cannot skip ahead past the checkout timestamp if they haven't watched to that point. This prevents bypassing the VSL. Once a user naturally reaches checkout, they can seek freely.

## Embedding in Webflow / WordPress

After `npm run build`, upload the `dist/` folder to your CDN. Then:

```html
<!-- In your page <head> — load pixels before player -->
<script>!function(f,b,e,v,n,t,s)...fbq('init','YOUR_ID')...</script>

<!-- Inject config and load player -->
<script>window.__VSL_CONFIG__ = { ... }</script>
<div id="root"></div>
<script type="module" src="https://cdn.example.com/vsl/assets/index-[hash].js"></script>
<link rel="stylesheet" href="https://cdn.example.com/vsl/assets/index-[hash].css">
```

## File Structure

```
tools/vsl-player/src/
├── config/schema.ts          # All TypeScript interfaces + Zod validation
├── state/machine.ts          # XState FSM — central state logic
├── services/persistence.ts   # localStorage with TTL + migration
├── services/tracking.ts      # Pixel adapters (Meta, GTM, TikTok, custom)
├── services/checkout.ts      # postMessage listener, abandonment detection
├── hooks/useVideoPlayer.ts   # HTML5 video API bindings
├── components/VSLPlayer.tsx  # Root component
└── components/*.tsx          # PauseOverlay, CheckoutPanel, ReturnModal, etc.
```

## Debugging

Set `debug: true` in config to show a state inspector overlay in the bottom-right corner of the player showing the current FSM state and context.
