
import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'index.html'),
        login: resolve(__dirname, 'login.html'),
        registro: resolve(__dirname, 'registro.html'),
        recuperar: resolve(__dirname, 'recuperar.html'),
        perfil: resolve(__dirname, 'perfil.html'),
        usuarios: resolve(__dirname, 'usuarios.html'),
        motocicletas: resolve(__dirname, 'motocicletas.html'),
        talleres: resolve(__dirname, 'talleres.html'),
        mantenimiento: resolve(__dirname, 'mantenimiento.html'),
      },
    },
  },
});

