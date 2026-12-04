import type { CrudOptions } from '../../../scripts/compartido/crud';
import { getStore } from '../../../scripts/compartido/data';
import { money } from '../../../scripts/compartido/ui';
import type { SessionUser } from '../../../scripts/compartido/types';
import type { Pago } from '../models/pago.model';

export function pagosView(user: SessionUser): CrudOptions<'pagos', Pago> {
  const talleresDisponibles = getStore('talleres').map((t) => t.nombre);

  return {
    storeKey: 'pagos',
    moduleKey: 'pagos',
    user,
    title: user.role === 'motociclista' ? 'Mis pagos' : 'Pagos registrados',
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
      cliente: user.role === 'motociclista' ? user.clienteNombre || '' : '',
      taller: user.role === 'taller' ? user.tallerNombre || '' : talleresDisponibles[0] || '',
      monto: 0,
      metodo: 'Efectivo',
      fecha: new Date().toISOString().slice(0, 10),
      estado: 'Pendiente',
    }),
  };
}
