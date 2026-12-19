import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/momento/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'push-handler.js'],
      manifest: {
        id: '/momento/',
        name: 'Momento — важные даты',
        short_name: 'Momento',
        description: 'Дни рождения, годовщины и памятные даты.',
        start_url: '/momento/',
        scope: '/momento/',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#365d4c',
        background_color: '#f6f5f2',
        lang: 'ru',
        categories: ['lifestyle', 'productivity'],
        icons: [
          { src: '/momento/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/momento/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        ],
      },
      workbox: {
        importScripts: ['/momento/push-handler.js'],
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        navigateFallback: '/momento/index.html',
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      },
      devOptions: { enabled: false },
    }),
  ],
  test: { environment: 'node' },
});
