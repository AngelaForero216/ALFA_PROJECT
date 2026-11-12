import type { CrudOptions } from '../../../scripts/compartido/crud';
import { getStore } from '../../../scripts/compartido/data';
import type { SessionUser } from '../../../scripts/compartido/types';
import type { Cita } from '../models/cita.model';

export function citasView(user: SessionUser): CrudOptions<'citas', Cita> {
  const serviciosDisponibles = getStore('servicios').map((s) => s.nombre);
  const talleresDisponibles = getStore('talleres').map((t) => t.nombre);

  return {
    storeKey: 'citas',
    moduleKey: 'citas',
    user,
    title: user.role === 'motociclista' ? 'Mis citas' : 'Citas agendadas',
    cols: [
      { key: 'cliente', label: 'Cliente' },
      { key: 'servicio', label: 'Servicio' },
      { key: 'taller', label: 'Taller' },
      { key: 'fecha', label: 'Fecha' },
      {
        key: 'estado',
        label: 'Estado',
        render: (r) =>
          `<span class="status-pill ${r.estado === 'Finalizada' ? 'status-ok' : r.estado === 'Cancelada' ? 'status-bad' : ''}">${r.estado}</span>`,
      },
    ],
    fields: [
      { key: 'cliente', label: 'Cliente', full: true },
      { key: 'servicio', label: 'Servicio', options: serviciosDisponibles },
      { key: 'taller', label: 'Taller', options: talleresDisponibles },
      { key: 'fecha', label: 'Fecha', type: 'datetime-local' },
      { key: 'estado', label: 'Estado', options: ['Pendiente', 'Confirmada', 'Finalizada', 'Cancelada'] },
    ],
    makeNew: () => ({
      id: Date.now(),
      cliente: user.role === 'motociclista' ? user.clienteNombre || '' : '',
      servicio: serviciosDisponibles[0] || '',
      taller: user.role === 'taller' ? user.tallerNombre || '' : talleresDisponibles[0] || '',
      fecha: new Date().toISOString().slice(0, 16),
      estado: 'Pendiente',
    }),
  };
}
