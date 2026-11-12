import { renderCrud } from '../../../scripts/compartido/crud';
import { getStore } from '../../../scripts/compartido/data';
import { mountDashboard } from '../../../scripts/compartido/ui';
import { motocicletasView } from '../views/motocicletas.view';
import type { Motocicleta } from '../models/motocicleta.model';

export function initMotocicletasController(): void {
  const ctx = mountDashboard({
    slug: 'motocicletas',
    title: 'Motocicletas',
    subtitle: 'Inventario y kilometraje',
  });

  if (!ctx) return;

  const talleresDisponibles = getStore('talleres').map((t) => t.nombre);

  renderCrud<'motocicletas', Motocicleta>(
    ctx.main,
    motocicletasView(ctx.user, talleresDisponibles)
  );
}

initMotocicletasController();
