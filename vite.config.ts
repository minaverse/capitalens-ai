import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// CAPITALENS AI — Zero-Cost First MVP
// Client-side only. No backend, no VPS, no paid DB, no always-on server.
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'pwa-icon.svg'],
      manifest: {
        name: 'CAPITALENS AI',
        short_name: 'CAPITALENS',
        description:
          'Platform simulasi investasi & kecerdasan finansial Indonesia-first. 100% client-side, zero-cost.',
        lang: 'id',
        theme_color: '#0f2a4a',
        background_color: '#f8fafc',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/pwa-icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
          {
            src: '/pwa-icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Bundle utama (>2 MiB karena ECharts + jsPDF) tetap di-precache.
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        // Cache the offline app shell (precache) — everything runs locally.
        globPatterns: ['**/*.{js,css,html,svg,woff2}'],
        runtimeCaching: [
          {
            // Demo datasets / local JSON served from the app itself.
            urlPattern: /^https?:\/\/localhost:5173\/data\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'capitalens-data',
              expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
        ],
      },
      devOptions: {
        // Do not enable the service worker in dev (avoids stale-cache confusion).
        enabled: false,
      },
    }),
  ],
  server: {
    port: 5173,
    strictPort: true,
  },
  preview: {
    port: 5173,
    strictPort: true,
  },
})
