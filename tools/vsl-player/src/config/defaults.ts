import type { VSLConfig } from './schema'

export const defaultConfig: Omit<VSLConfig, 'videoUrl' | 'stages' | 'pauseMessages' | 'checkout' | 'tracking' | 'persistence'> = {
  returnExperience: {
    options: {
      continueLabel: 'Continuar de onde parei',
      restartLabel: 'Assistir do zero',
      checkoutLabel: 'Ir direto para o checkout',
    },
    resetEventDeduplication: false,
  },
  mobile: {
    startMuted: true,
    showUnmuteButton: true,
    checkoutLayout: 'fullscreen',
  },
  desktop: {
    checkoutLayout: 'minimize_video',
  },
  animation: {
    minimizeTransitionMs: 600,
    overlayFadeMs: 300,
    checkoutSlideMs: 500,
  },
  debug: false,
}
