import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const base = mode === 'gh-pages' ? '/Metas-de-ahorro/' : '/';

  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icon.svg', 'apple-touch-icon.png'],
        manifest: {
          name: 'Mis Metas v2 — Presupuesto y Ahorro',
          short_name: 'Mis Metas',
          description: 'App local para llevar tu presupuesto mensual y tus metas de ahorro.',
          theme_color: '#0b1120',
          background_color: '#0b1120',
          display: 'standalone',
          orientation: 'portrait',
          lang: 'es',
          start_url: base,
          scope: base,
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any maskable',
            },
          ],
        },
      }),
    ],
    server: {
      host: true,
      port: 5173,
    },
  };
});
