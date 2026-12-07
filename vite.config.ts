// Propósito: Configurar Vite y las páginas de entrada del proyecto ALFA.
// Elaborado por: Angela Forero.

import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'index.html'),
        mantenimiento: resolve(__dirname, 'mantenimiento.html'),
      },
    },
  },
});
