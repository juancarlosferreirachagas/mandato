import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    chunkSizeWarningLimit: 3600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('recharts') || id.includes('d3-')) {
              return 'graficos';
            }
            if (id.includes('@tanstack')) {
              return 'tabela';
            }
            if (id.includes('framer-motion')) {
              return 'animacoes';
            }
            return 'vendor';
          }
          if (id.includes('diariosCatalogoReal')) {
            return 'acervo-diarios';
          }
        },
      },
    },
  },
});
