import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// Cross-origin isolation lets Video mode's Whisper use several CPU threads (about 3× faster on
// WebAssembly, for phones without WebGPU). "credentialless" still allows the model download from
// Hugging Face (a CORS fetch). Same headers as vercel.json, so dev and preview behave like production.
const isolation = { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'credentialless' }

export default defineConfig({
  // Whisper runs in a module worker that loads Transformers.js
  worker: { format: 'es' },
  server: { headers: isolation },
  preview: { headers: isolation },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'icon-192.png', 'icon-512.png'],
      workbox: {
        // also cache the Devanagari font and icons so the app works fully offline
        globPatterns: ['**/*.{js,css,html,woff2,png,svg}'],
        // Read mode's OCR files (~7 MB a phone downloads: worker, one core, eng + hin models) are NOT precached,
        // so installing the app stays light. They are cached the first time Read mode loads them.
        // Video mode's Whisper files are not precached either (globPatterns skips .wasm and .mjs): the ONNX
        // runtime (~27 MB) and the speech model (77 or 249 MB, from Hugging Face) are cached by
        // Transformers.js itself the first time Video makes subtitles.
        // Sign mode's clips (~13 MB in all, about 50 KB each, public/signs/) are not precached either (globPatterns skips .mp4):
        // each one is cached the first time it's shown, so signs used once keep working offline.
        globIgnores: ['tesseract/**'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/tesseract/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'saathi-ocr',
              expiration: { maxEntries: 10 },
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/signs/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'awaaz-signs',
              expiration: { maxEntries: 400 },
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
      },
      manifest: {
        name: 'Awaaz आवाज़',
        short_name: 'Awaaz',
        description: 'Accessibility companion for blind, deaf and mute users',
        theme_color: '#000000',
        background_color: '#000000',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          // the glyph sits inside the maskable safe zone, so the same file works when Android crops it to a circle
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
