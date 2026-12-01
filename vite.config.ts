import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.png'],
      manifest: {
        name: 'Leonida — Mapa de GTA VI',
        short_name: 'Leonida',
        description: 'Missões secretas, easter eggs, mistérios e eventos de GTA VI, com horário e vídeos.',
        lang: 'pt-BR',
        start_url: '.',
        scope: '.',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0B2430',
        theme_color: '#0B2430',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,webp,json}'],
        globIgnores: ['**/*.woff', 'tiles-jogo/4/**', 'tiles-jogo/5/**'],
        runtimeCaching: [{
          urlPattern: /\/tiles-jogo\/[45]\/\d+\/\d+\.webp$/,
          handler: 'CacheFirst',
          options: { cacheName: 'tiles-jogo', cacheableResponse: { statuses: [200] } },
        }],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});
