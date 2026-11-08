import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'index.html'),
        motocicletas: resolve(__dirname, 'motocicletas.html'),
      },
    },
  },
});
