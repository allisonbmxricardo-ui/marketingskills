import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { VSLConfigSchema } from './config/schema'
import exampleConfig from './config/example.config'
import VSLPlayer from './components/VSLPlayer'
import './main.css'

// Host page injects window.__VSL_CONFIG__ for custom deployments.
// Falls back to the bundled example config for development.
const rawConfig = (window as typeof window & { __VSL_CONFIG__?: unknown }).__VSL_CONFIG__ ?? exampleConfig

const result = VSLConfigSchema.safeParse(rawConfig)

if (!result.success) {
  console.error('[VSL Player] Invalid config:', result.error.format())
  throw new Error('Invalid VSL Player configuration. Check the console for details.')
}

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')

createRoot(root).render(
  <StrictMode>
    <VSLPlayer config={result.data} />
  </StrictMode>,
)
