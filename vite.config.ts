
import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        // Página principal
        index: resolve(__dirname, 'index.html'),

        // Gestión de usuarios
        login: resolve(__dirname, 'login.html'),
        registro: resolve(__dirname, 'registro.html'),
        recuperar: resolve(__dirname, 'recuperar.html'),
        perfil: resolve(__dirname, 'perfil.html'),
        usuarios: resolve(__dirname, 'usuarios.html'),

        // Gestión de motos
        motocicletas: resolve(__dirname, 'motocicletas.html'),

        // Gestión de talleres
        talleres: resolve(__dirname, 'talleres.html'),

        // Servicio de mantenimiento
        mantenimiento: resolve(__dirname, 'mantenimiento.html'),

        // Gestión integral
        dashboard: resolve(__dirname, 'dashboard.html'),
        citas: resolve(__dirname, 'citas.html'),
        cotizaciones: resolve(__dirname, 'cotizaciones.html'),
        pagos: resolve(__dirname, 'pagos.html'),
      },
    },
  },
});


