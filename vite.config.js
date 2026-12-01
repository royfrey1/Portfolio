import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

// Precarga SOLO la fuente del título del hero (Bricolage Grotesque, subconjunto latino) en el build:
// busca el .woff2 con hash emitido y agrega <link rel="preload" as="font" crossorigin> al <head> (tarea 28b).
function preloadHeroFont() {
  return {
    name: 'selva-preload-hero-font',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const file = Object.keys(ctx.bundle ?? {}).find((f) =>
          /bricolage-grotesque-latin-opsz-normal-[\w-]+\.woff2$/.test(f)
        )
        if (!file) return html
        return [
          {
            tag: 'link',
            attrs: { rel: 'preload', href: `/${file}`, as: 'font', type: 'font/woff2', crossorigin: '' },
            injectTo: 'head',
          },
        ]
      },
    },
  }
}

export default defineConfig({
  plugins: [react(), preloadHeroFont()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
