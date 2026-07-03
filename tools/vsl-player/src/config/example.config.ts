import type { VSLConfig } from './schema'

const exampleConfig: VSLConfig = {
  videoUrl: 'https://example.com/video/vsl-principal.mp4',
  posterUrl: 'https://example.com/video/poster.jpg',
  title: 'VSL Principal — Produto X',

  stages: [
    { id: 'intro',    label: 'Introdução',   fromSeconds: 0,    toSeconds: 120  },
    { id: 'pain',     label: 'Dor/Problema', fromSeconds: 120,  toSeconds: 300  },
    { id: 'demo',     label: 'Demonstração', fromSeconds: 300,  toSeconds: 600  },
    { id: 'proof',    label: 'Prova',        fromSeconds: 600,  toSeconds: 900  },
    { id: 'offer',    label: 'Oferta',       fromSeconds: 900,  toSeconds: 1100 },
    { id: 'price',    label: 'Preço',        fromSeconds: 1100, toSeconds: 1300 },
    { id: 'checkout', label: 'Checkout',     fromSeconds: 1300, toSeconds: 1500 },
    { id: 'closing',  label: 'Fechamento',   fromSeconds: 1500, toSeconds: 9999 },
  ],

  pauseMessages: [
    {
      fromSeconds: 0,
      toSeconds: 120,
      text: 'Ei! Você está perdendo o começo da história. Dá play e continua — vai valer a pena.',
      cta: { label: 'Continuar assistindo', action: 'resume' },
    },
    {
      fromSeconds: 120,
      toSeconds: 300,
      text: 'Boa parte de quem parou aqui foi exatamente porque estava se reconhecendo. Continua, tem solução.',
      cta: { label: 'Ver a solução', action: 'resume' },
    },
    {
      fromSeconds: 300,
      toSeconds: 600,
      text: 'Você acabou de ver como isso funciona na prática. A próxima parte mostra os resultados reais.',
      cta: { label: 'Ver os resultados', action: 'resume' },
    },
    {
      fromSeconds: 600,
      toSeconds: 900,
      text: 'Olha quantas pessoas já transformaram os resultados com isso. Próximo passo: ver a oferta.',
      cta: { label: 'Ver a oferta', action: 'resume' },
    },
    {
      fromSeconds: 900,
      toSeconds: 1100,
      text: 'Pode acreditar, é muito mais barato do que você está imaginando. Espera mais um pouco.',
      cta: { label: 'Ver o preço', action: 'resume' },
    },
    {
      fromSeconds: 1100,
      toSeconds: 1300,
      text: 'O preço que você vai ver agora é especial. Não vai encontrar isso em outro lugar.',
      cta: { label: 'Continuar', action: 'resume' },
    },
    {
      fromSeconds: 1300,
      toSeconds: 9999,
      text: 'Você está a um passo. Preenche os dados e garante sua vaga agora.',
      cta: { label: 'Ir para o checkout', action: 'goto_checkout' },
    },
  ],

  checkout: {
    triggerAtSeconds: 1300,
    mode: 'iframe',
    url: 'https://pay.example.com/checkout/produto-x',
    iframeOptions: {
      allowedOrigins: ['https://pay.example.com'],
    },
    abandonmentDetection: {
      enabled: true,
      gracePeriodSeconds: 30,
    },
    purchaseConfirmation: {
      method: 'postMessage',
      successParam: 'purchase',
      successValue: 'complete',
    },
    onVideoEndBeforeThreshold: 'open_checkout',
  },

  tracking: {
    adapters: [
      { type: 'meta_pixel', pixelId: '123456789012345' },
      { type: 'gtm' },
      { type: 'tiktok_pixel', pixelId: 'CABCDEFGHIJ' },
    ],
    deduplication: {
      scope: 'lead',
      events: ['checkout_initiated', 'purchase_completed'],
    },
  },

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

  persistence: {
    storageKey: 'produto-x-vsl',
    saveIntervalSeconds: 5,
    ttlDays: 30,
  },

  debug: false,
}

export default exampleConfig
