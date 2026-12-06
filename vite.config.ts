import { defineConfig } from 'vite';
import { resolve } from 'path';
import autoprefixer from 'autoprefixer';

export default defineConfig({
  css: { postcss: { plugins: [autoprefixer()] } },
  build: {
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'index.html'),
        mantenimiento: resolve(__dirname, 'mantenimiento.html'),
      },
    },
  },
});
