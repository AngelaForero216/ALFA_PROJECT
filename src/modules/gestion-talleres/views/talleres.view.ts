import type { CrudOptions } from '../../../scripts/compartido/crud';
import type { SessionUser } from '../../../scripts/compartido/types';
import type { Taller } from '../models/taller.model';

export function talleresView(user: SessionUser): CrudOptions<'talleres', Taller> {
  return {
    storeKey: 'talleres',
    moduleKey: 'talleres',
    user,
    title: user.role === 'taller' ? 'Mi taller' : 'Talleres',
    cols: [
      { key: 'nombre', label: 'Nombre' },
      { key: 'direccion', label: 'Dirección' },
      { key: 'horario', label: 'Horario' },
      { key: 'capacidad', label: 'Capacidad' },
      {
        key: 'estado',
        label: 'Estado',
        render: (r) => `<span class="status-pill ${r.estado === 'Abierto' ? 'status-ok' : 'status-bad'}">${r.estado}</span>`,
      },
    ],
    fields: [
      { key: 'nombre', label: 'Nombre' },
      { key: 'direccion', label: 'Dirección', full: true },
      { key: 'horario', label: 'Horario' },
      { key: 'capacidad', label: 'Capacidad', type: 'number' },
      { key: 'estado', label: 'Estado', options: ['Abierto', 'Cerrado'] },
    ],
    makeNew: () => ({
      id: Date.now(),
      nombre: '',
      direccion: '',
      horario: '',
      capacidad: 0,
      estado: 'Abierto',
    }),
  };
}
