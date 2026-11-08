import { renderCrud } from '../compartido/crud';
import { mountDashboard } from '../compartido/ui';
import type { Motocicleta } from '../compartido/types';
import { ALERTA_KM, getStore } from '../compartido/data';

/* Módulo Motocicletas — admin ve todas, motociclista solo las suyas. */

const ctx = mountDashboard({ slug: 'motocicletas', title: 'Motocicletas', subtitle: 'Inventario y kilometraje' });

if (ctx) {
  // Talleres reales registrados en el sistema (módulo Talleres), para elegir
  // uno al crear/editar una moto — nunca una lista inventada.
  const talleresDisponibles = getStore('talleres').map((t) => t.nombre);

  renderCrud<'motocicletas', Motocicleta>(ctx.main, {
    storeKey: 'motocicletas',
    moduleKey: 'motocicletas',
    user: ctx.user,
    title: ctx.user.role === 'motociclista' ? 'Mis motocicletas' : 'Motocicletas registradas',
    cols: [
      { key: 'placa', label: 'Placa' },
      { key: 'marca', label: 'Marca' },
      { key: 'modelo', label: 'Modelo' },
      { key: 'anio', label: 'Año' },
      { key: 'color', label: 'Color' },
      {
        key: 'kilometraje',
        label: 'KM',
        render: (r) => {
          const warn = r.kilometraje >= ALERTA_KM;
          return `${Number(r.kilometraje).toLocaleString('es-CO')} ${warn ? '<span class="status-pill status-bad">Alerta</span>' : ''}`;
        },
      },
      { key: 'propietario', label: 'Propietario' },
      { key: 'taller', label: 'Taller' },
    ],
    fields: [
      { key: 'placa', label: 'Placa' },
      { key: 'marca', label: 'Marca' },
      { key: 'modelo', label: 'Modelo' },
      { key: 'anio', label: 'Año', type: 'number' },
      { key: 'color', label: 'Color' },
      { key: 'kilometraje', label: 'Kilometraje', type: 'number' },
      { key: 'propietario', label: 'Propietario', full: true },
      { key: 'taller', label: 'Taller asociado', options: talleresDisponibles, full: true },
    ],
    makeNew: () => ({
      id: Date.now(),
      placa: '',
      marca: '',
      modelo: '',
      anio: new Date().getFullYear(),
      color: '',
      kilometraje: 0,
      propietario: ctx.user.role === 'motociclista' ? ctx.user.clienteNombre || '' : '',
      taller: talleresDisponibles[0] || '',
    }),
  });
}
