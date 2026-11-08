import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'index.html'),
        dashboard: resolve(__dirname, 'dashboard.html'),
        citas: resolve(__dirname, 'citas.html'),
        cotizaciones: resolve(__dirname, 'cotizaciones.html'),
        pagos: resolve(__dirname, 'pagos.html'),
      },
    },
  },
});
