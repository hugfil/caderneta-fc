import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  // Data da publicação, para o email de feedback dizer que versão a pessoa tem.
  define: { __BUILD_DATE__: JSON.stringify(new Date().toISOString()) },
  build: {
    // O SDK do Firestore (com cache offline) é a maior parte do peso; separado em chunks próprios
    // fica em cache do browser entre versões da app.
    chunkSizeWarningLimit: 700,
    rolldownOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/@firebase/') || id.includes('node_modules/firebase/'))
            return 'firebase'
          if (/node_modules\/(react|react-dom|react-router|scheduler)\//.test(id)) return 'react'
        },
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'Caderneta FC',
        short_name: 'Caderneta FC',
        description: 'Regista as tuas cadernetas de cromos de futebol.',
        lang: 'pt-PT',
        theme_color: '#0B0F19',
        background_color: '#0B0F19',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        id: '/',
        orientation: 'any',
        categories: ['sports', 'entertainment'],
        // Atalhos no ícone da app (toque longo no Android, botão direito no computador).
        shortcuts: [
          { name: 'Registar saqueta', short_name: 'Registar', url: '/registo' },
          { name: 'Caderneta', url: '/caderneta' },
          { name: 'Trocas', url: '/trocas' },
        ],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Tudo o que a app precisa para abrir sem rede, incluindo as fontes (só woff2: todos os
        // browsers atuais o leem, o .woff antigo nunca chega a ser pedido).
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'],
        // O login do Firebase usa /__/auth/*: nunca servir o index.html da cache nessas rotas.
        navigateFallbackDenylist: [/^\/__\//],
      },
    }),
  ],
})
