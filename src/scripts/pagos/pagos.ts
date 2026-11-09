import { renderCrud } from '../compartido/crud';
import { mountDashboard, money } from '../compartido/ui';
import { getStore } from '../compartido/data';
import type { Pago } from '../compartido/types';

/* Módulo Pagos — parte del mismo panel. */

const ctx = mountDashboard({ slug: 'pagos', title: 'Pagos', subtitle: 'Registro de pagos por servicio' });

if (ctx) {
  const talleresDisponibles = getStore('talleres').map((t) => t.nombre);

  renderCrud<'pagos', Pago>(ctx.main, {
    storeKey: 'pagos',
    moduleKey: 'pagos',
    user: ctx.user,
    title: ctx.user.role === 'motociclista' ? 'Mis pagos' : 'Pagos registrados',
    cols: [
      { key: 'cliente', label: 'Cliente' },
      { key: 'taller', label: 'Taller' },
      { key: 'monto', label: 'Monto', render: (r) => money(r.monto) },
      { key: 'metodo', label: 'Método' },
      { key: 'fecha', label: 'Fecha' },
      {
        key: 'estado',
        label: 'Estado',
        render: (r) =>
          `<span class="status-pill ${r.estado === 'Pagado' ? 'status-ok' : r.estado === 'Pendiente' ? 'status-bad' : ''}">${r.estado}</span>`,
      },
    ],
    fields: [
      { key: 'cliente', label: 'Cliente', full: true },
      { key: 'taller', label: 'Taller', options: talleresDisponibles },
      { key: 'monto', label: 'Monto (COP)', type: 'number' },
      { key: 'metodo', label: 'Método', options: ['Efectivo', 'Tarjeta', 'Nequi', 'Daviplata', 'Transferencia'] },
      { key: 'fecha', label: 'Fecha', type: 'date' },
      { key: 'estado', label: 'Estado', options: ['Pendiente', 'Parcial', 'Pagado'] },
    ],
    makeNew: () => ({
      id: Date.now(),
      cliente: ctx.user.role === 'motociclista' ? ctx.user.clienteNombre || '' : '',
      taller: ctx.user.role === 'taller' ? ctx.user.tallerNombre || '' : talleresDisponibles[0] || '',
      monto: 0,
      metodo: 'Efectivo',
      fecha: new Date().toISOString().slice(0, 10),
      estado: 'Pendiente',
    }),
  });
}
