import { renderCrud } from '../compartido/crud';
import { mountDashboard } from '../compartido/ui';
import type { Mantenimiento } from '../compartido/types';

/* Módulo Mantenimiento — filtrado por rol. */

const ctx = mountDashboard({ slug: 'mantenimiento', title: 'Mantenimiento', subtitle: 'Órdenes de servicio y seguimiento' });

if (ctx) {
  renderCrud<'mantenimientos', Mantenimiento>(ctx.main, {
    storeKey: 'mantenimientos',
    moduleKey: 'mantenimiento',
    user: ctx.user,
    title: 'Órdenes de mantenimiento',
    cols: [
      { key: 'id', label: 'Orden #' },
      { key: 'moto', label: 'Moto' },
      { key: 'cliente', label: 'Cliente' },
      { key: 'taller', label: 'Taller' },
      { key: 'etapa', label: 'Etapa' },
      { key: 'mecanico', label: 'Mecánico' },
      { key: 'fecha', label: 'Fecha' },
      {
        key: 'estado',
        label: 'Estado',
        render: (r) =>
          `<span class="status-pill ${r.estado === 'Finalizado' ? 'status-ok' : r.estado === 'Pendiente' ? 'status-bad' : ''}">${r.estado}</span>`,
      },
    ],
    fields: [
      { key: 'moto', label: 'Placa moto' },
      { key: 'cliente', label: 'Cliente' },
      { key: 'taller', label: 'Taller' },
      { key: 'etapa', label: 'Etapa', options: ['Recepción', 'Diagnóstico', 'Orden de trabajo', 'Servicios realizados', 'Entrega'] },
      { key: 'mecanico', label: 'Mecánico' },
      { key: 'fecha', label: 'Fecha', type: 'date' },
      { key: 'estado', label: 'Estado', options: ['Pendiente', 'Aprobado', 'En proceso', 'Finalizado'] },
    ],
    makeNew: () => ({
      id: Date.now(),
      moto: '',
      cliente: ctx.user.role === 'motociclista' ? ctx.user.clienteNombre || '' : '',
      taller: ctx.user.role === 'taller' ? ctx.user.tallerNombre || '' : '',
      etapa: 'Recepción',
      mecanico: '—',
      fecha: new Date().toISOString().slice(0, 10),
      estado: 'Pendiente',
    }),
  });
}
