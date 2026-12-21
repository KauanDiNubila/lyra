import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

const backendKeepingTheHost = { target: 'http://localhost:8080', changeOrigin: false }

export default defineConfig({
  base: '/app/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{js,css,html}', 'assets/geist-latin-wght-*.woff2', 'apple-touch-icon.png'],
        runtimeCaching: [
          {
            urlPattern: ({ url, sameOrigin }) =>
              sameOrigin && /^\/api\/(me|weights|plans(\/.+)?|diary\/.+)$/.test(url.pathname),
            handler: 'NetworkFirst',
            options: { cacheName: 'lyra-api', cacheableResponse: { statuses: [200] } },
          },
          {
            urlPattern: ({ url }) => url.hostname.endsWith('.googleusercontent.com'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'lyra-avatar', cacheableResponse: { statuses: [200] } },
          },
        ],
        globIgnores: ['**/node_modules/**/*', '**/zxing_reader-*', '**/ponyfill-*'],
      },
      manifest: {
        name: 'Lyra',
        short_name: 'Lyra',
        description: 'Diet tracker built around your diet plan',
        lang: 'pt-BR',
        start_url: '/app/',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#111111',
        icons: [
          { src: 'lyra.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, './src') },
  },
  server: {
    proxy: {
      '/api': backendKeepingTheHost,
      '/oauth2': backendKeepingTheHost,
      '/login': backendKeepingTheHost,
    },
  },
  test: {
    environment: 'jsdom',
    env: { TZ: 'America/Sao_Paulo' },
    setupFiles: ['./src/setupTests.ts'],
    css: true,
  },
})
