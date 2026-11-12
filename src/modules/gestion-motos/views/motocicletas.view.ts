import type { CrudOptions } from '../../../scripts/compartido/crud';
import { ALERTA_KM } from '../../../scripts/compartido/data';
import type { Motocicleta } from '../models/motocicleta.model';
import type { SessionUser } from '../../../scripts/compartido/types';

export function motocicletasView(
  user: SessionUser,
  talleresDisponibles: string[]
): CrudOptions<'motocicletas', Motocicleta> {
  return {
    storeKey: 'motocicletas',
    moduleKey: 'motocicletas',
    user,
    title: user.role === 'motociclista' ? 'Mis motocicletas' : 'Motocicletas registradas',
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
          return `${Number(r.kilometraje).toLocaleString('es-CO')} ${
            warn ? '<span class="status-pill status-bad">Alerta</span>' : ''
          }`;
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
      propietario: user.role === 'motociclista' ? user.clienteNombre || '' : '',
      taller: talleresDisponibles[0] || '',
    }),
  };
}
