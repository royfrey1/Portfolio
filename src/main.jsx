import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Analytics } from '@vercel/analytics/react'
// Tipografías (fontsource, font-display: swap). Van acá y no en index.css: así Vite procesa sus url() y copia
// los .woff2 a dist/ (tarea 28b). opsz.css = Bricolage con ejes de peso 200–800 y tamaño óptico.
import '@fontsource-variable/bricolage-grotesque/opsz.css'
import '@fontsource-variable/geist'
import '@fontsource/instrument-serif/400-italic.css' // solo el acento cursivo del titular del hero
import './index.css'
import './i18n' // idiomas: detección, recursos y <html lang>
import { listenTrackedClicks } from './lib/analytics'
import App from './App.jsx'

// Eventos de Vercel Analytics por clic (data-track), tarea 43
listenTrackedClicks()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
      <Analytics />
    </BrowserRouter>  
  </StrictMode>,
)
