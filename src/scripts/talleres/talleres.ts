import { renderCrud } from '../compartido/crud';
import { mountDashboard } from '../compartido/ui';
import type { Taller } from '../compartido/types';

/* Módulo Talleres — admin ve todos, taller ve solo el propio,
   motociclista ve catálogo en modo lectura. */

const ctx = mountDashboard({ slug: 'talleres', title: 'Talleres', subtitle: 'Red de sucursales ALFA' });

if (ctx) {
  renderCrud<'talleres', Taller>(ctx.main, {
    storeKey: 'talleres',
    moduleKey: 'talleres',
    user: ctx.user,
    title: ctx.user.role === 'taller' ? 'Mi taller' : 'Talleres',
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
    makeNew: () => ({ id: Date.now(), nombre: '', direccion: '', horario: '', capacidad: 0, estado: 'Abierto' }),
  });
}
