import { renderCrud } from '../compartido/crud';
import { mountDashboard, money } from '../compartido/ui';
import { getStore } from '../compartido/data';
import type { Cotizacion } from '../compartido/types';

/* Módulo Cotizaciones — parte del mismo panel. */

const ctx = mountDashboard({ slug: 'cotizaciones', title: 'Cotizaciones', subtitle: 'Presupuestos de servicio' });

if (ctx) {
  const serviciosDisponibles = getStore('servicios').map((s) => s.nombre);
  const talleresDisponibles = getStore('talleres').map((t) => t.nombre);

  renderCrud<'cotizaciones', Cotizacion>(ctx.main, {
    storeKey: 'cotizaciones',
    moduleKey: 'cotizaciones',
    user: ctx.user,
    title: ctx.user.role === 'motociclista' ? 'Mis cotizaciones' : 'Cotizaciones',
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
      cliente: ctx.user.role === 'motociclista' ? ctx.user.clienteNombre || '' : '',
      taller: ctx.user.role === 'taller' ? ctx.user.tallerNombre || '' : talleresDisponibles[0] || '',
      servicio: serviciosDisponibles[0] || '',
      total: 0,
      estado: 'Pendiente',
    }),
  });
}
