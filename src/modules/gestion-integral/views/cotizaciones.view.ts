import type { CrudOptions } from '../../../scripts/compartido/crud';
import { getStore } from '../../../scripts/compartido/data';
import { money } from '../../../scripts/compartido/ui';
import type { SessionUser } from '../../../scripts/compartido/types';
import type { Cotizacion } from '../models/cotizacion.model';

export function cotizacionesView(user: SessionUser): CrudOptions<'cotizaciones', Cotizacion> {
  const serviciosDisponibles = getStore('servicios').map((s) => s.nombre);
  const talleresDisponibles = getStore('talleres').map((t) => t.nombre);

  return {
    storeKey: 'cotizaciones',
    moduleKey: 'cotizaciones',
    user,
    title: user.role === 'motociclista' ? 'Mis cotizaciones' : 'Cotizaciones',
    cols: [
      { key: 'cliente', label: 'Cliente' },
      { key: 'taller', label: 'Taller' },
      { key: 'servicio', label: 'Servicio' },
      { key: 'total', label: 'Total', render: (r) => money(r.total) },
      {
        key: 'estado',
        label: 'Estado',
        render: (r) =>
          `<span class="status-pill ${r.estado === 'Aceptada' ? 'status-ok' : r.estado === 'Rechazada' ? 'status-bad' : ''}">${r.estado}</span>`,
      },
    ],
    fields: [
      { key: 'cliente', label: 'Cliente', full: true },
      { key: 'taller', label: 'Taller', options: talleresDisponibles },
      { key: 'servicio', label: 'Servicio', options: serviciosDisponibles, full: true },
      { key: 'total', label: 'Total (COP)', type: 'number' },
      { key: 'estado', label: 'Estado', options: ['Pendiente', 'Aceptada', 'Rechazada'] },
    ],
    makeNew: () => ({
      id: Date.now(),
      cliente: user.role === 'motociclista' ? user.clienteNombre || '' : '',
      taller: user.role === 'taller' ? user.tallerNombre || '' : talleresDisponibles[0] || '',
      servicio: serviciosDisponibles[0] || '',
      total: 0,
      estado: 'Pendiente',
    }),
  };
}
