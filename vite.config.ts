import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    allowedHosts: true,
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'pwa-192x192.png', 'pwa-512x512.png', 'bills-stocks-logo.png', 'bills-stocks-icon.png', 'robots.txt'],
      manifest: {
        name: 'Bills & Stocks - Billing & Inventory Management',
        short_name: 'Bills & Stocks',
        description: 'Bills & Stocks - Offline-First Retail & Wholesale Billing System',
        start_url: '/',
        scope: '/',
        theme_color: '#0A2E6E',
        background_color: '#F8FAFC',
        display: 'standalone',
        orientation: 'portrait-primary',
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        globPatterns: ['**/*.{js,css,html,svg,woff,woff2,png,jpg,jpeg}'],
        runtimeCaching: [], // No network caching for Supabase; Dexie handles all data offline
      },
    }),
  ],
});
