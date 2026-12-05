import { renderCrud } from '../compartido/crud';
import { mountDashboard } from '../compartido/ui';
import type { Usuario } from '../compartido/types';

/* Módulo Usuarios — exclusivo de admin. */
const ctx = mountDashboard({
  slug: 'usuarios',
  title: 'Usuarios',
  subtitle: 'Gestión global de cuentas del sistema',
});

if (ctx) {
  renderCrud<'usuarios', Usuario>(ctx.main, {
    storeKey: 'usuarios',
    moduleKey: 'usuarios',
    user: ctx.user,
    title: 'Usuarios registrados',
    cols: [
      { key: 'id', label: 'ID' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'email', label: 'Correo' },
      { key: 'rol', label: 'Rol' },
      { key: 'telefono', label: 'Teléfono' },
      {
        key: 'estado',
        label: 'Estado',
        render: (r) =>
          `<span class="status-pill ${r.estado === 'Activo' ? 'status-ok' : 'status-bad'}">${r.estado}</span>`,
      },
    ],
    fields: [
      { key: 'nombre', label: 'Nombre' },
      { key: 'email', label: 'Correo', type: 'email' },
      { key: 'telefono', label: 'Teléfono' },
      {
        key: 'rol',
        label: 'Rol',
        options: ['Administrador', 'Motociclista', 'Mecánico', 'Taller'],
      },
      {
        key: 'estado',
        label: 'Estado',
        options: ['Activo', 'Inactivo'],
      },
    ],
    makeNew: () => ({
      id: Date.now(),
      nombre: '',
      email: '',
      telefono: '',
      rol: 'Motociclista',
      estado: 'Activo',
    }),
  });
}
