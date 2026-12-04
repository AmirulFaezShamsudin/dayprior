/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import pkg from './package.json' with { type: 'json' };

// https://vite.dev/config/
export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  // Only variables with these prefixes reach the app. NEXT_PUBLIC_ lets it use
  // the public Supabase URL/key that Vercel's Supabase integration creates.
  // Secret keys (SUPABASE_SERVICE_ROLE_KEY, SUPABASE_SECRET_KEY, POSTGRES_*)
  // have no such prefix, so they are never included.
  envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
  plugins: [
    react(),
    tailwindcss(),
    // Service worker: saves the app's files on the phone so it opens offline.
    // Task data is already on the phone (IndexedDB); this caches only the app itself.
    VitePWA({
      registerType: 'prompt', // ask before switching to a new version
      manifest: false, // we keep our own public/manifest.webmanifest
      injectRegister: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,webmanifest}'],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
