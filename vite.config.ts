import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      // Offline: the ₱ sign lives in the latin-ext font file, so cache both latin files.
      workbox: { globPatterns: ['**/*.{js,css,html}', '**/*-latin-*.woff2'] },
      manifest: {
        name: 'Pinansyus',
        short_name: 'Pinansyus',
        description: 'Local-first personal expense tracker',
        theme_color: '#faf9fc',
        background_color: '#faf9fc',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
