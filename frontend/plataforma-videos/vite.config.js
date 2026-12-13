import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate', // se actualiza sola cuando subes cambios
      includeAssets: ['apple-touch-icon.png'],
      manifest: {
        name: 'KongHub',
        short_name: 'KongHub',
        description: 'Videos, clips y más',
        theme_color: '#0f0f0f',
        background_color: '#0f0f0f',
        display: 'standalone', // se abre sin la barra del navegador
        start_url: '/',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Que la función de vista previa (/api/og) no pase por la app
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
})