import type { CrudOptions } from '../../../scripts/compartido/crud';
import type { SessionUser } from '../../../scripts/compartido/types';
import type { Mantenimiento } from '../models/mantenimiento.model';

export function mantenimientoView(
  user: SessionUser,
): CrudOptions<'mantenimientos', Mantenimiento> {
  return {
    storeKey: 'mantenimientos',
    moduleKey: 'mantenimiento',
    user,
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
      {
        key: 'etapa',
        label: 'Etapa',
        options: ['Recepción', 'Diagnóstico', 'Orden de trabajo', 'Servicios realizados', 'Entrega'],
      },
      { key: 'mecanico', label: 'Mecánico' },
      { key: 'fecha', label: 'Fecha', type: 'date' },
      {
        key: 'estado',
        label: 'Estado',
        options: ['Pendiente', 'Aprobado', 'En proceso', 'Finalizado'],
      },
    ],
    makeNew: () => ({
      id: Date.now(),
      moto: '',
      cliente: user.role === 'motociclista' ? user.clienteNombre || '' : '',
      taller: user.role === 'taller' ? user.tallerNombre || '' : '',
      etapa: 'Recepción',
      mecanico: '—',
      fecha: new Date().toISOString().slice(0, 10),
      estado: 'Pendiente',
    }),
  };
}
