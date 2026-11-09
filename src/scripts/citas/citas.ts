import { renderCrud } from '../compartido/crud';
import { mountDashboard } from '../compartido/ui';
import { getStore } from '../compartido/data';
import type { Cita } from '../compartido/types';

/* Módulo Citas — parte del mismo panel (mismo sidebar, mismos estilos). */

const ctx = mountDashboard({ slug: 'citas', title: 'Citas', subtitle: 'Agenda de visitas a los talleres' });

if (ctx) {
  // Servicios y talleres reales ya registrados, para no inventar opciones.
  const serviciosDisponibles = getStore('servicios').map((s) => s.nombre);
  const talleresDisponibles = getStore('talleres').map((t) => t.nombre);

  renderCrud<'citas', Cita>(ctx.main, {
    storeKey: 'citas',
    moduleKey: 'citas',
    user: ctx.user,
    title: ctx.user.role === 'motociclista' ? 'Mis citas' : 'Citas agendadas',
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
      cliente: ctx.user.role === 'motociclista' ? ctx.user.clienteNombre || '' : '',
      servicio: serviciosDisponibles[0] || '',
      taller: ctx.user.role === 'taller' ? ctx.user.tallerNombre || '' : talleresDisponibles[0] || '',
      fecha: new Date().toISOString().slice(0, 16),
      estado: 'Pendiente',
    }),
  });
}
