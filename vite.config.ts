import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'lion-mark.svg', 'favicon.ico'],
      manifest: {
        name: 'LTJ APP · Cobranza',
        short_name: 'LTJ APP',
        description: 'Gestión operativa de reports, EDP y cobranza LTJ',
        theme_color: '#111411',
        background_color: '#111411',
        display: 'standalone',
        lang: 'es',
        icons: [
          {
            src: '/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
      },
    }),
  ],
});
