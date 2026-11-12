import type { CrudOptions } from '../../../scripts/compartido/crud';
import type { Usuario, SessionUser } from '../models/usuario.model';

export function usuariosView(user: SessionUser): CrudOptions<'usuarios', Usuario> {
  return {
    storeKey: 'usuarios',
    moduleKey: 'usuarios',
    user,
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
  };
}
