import { renderCrud } from '../../../scripts/compartido/crud';
import { mountDashboard } from '../../../scripts/compartido/ui';
import { talleresView } from '../views/talleres.view';
import type { Taller } from '../models/taller.model';

export function initTalleresController(): void {
  const ctx = mountDashboard({
    slug: 'talleres',
    title: 'Talleres',
    subtitle: 'Red de sucursales ALFA',
  });

  if (!ctx) return;

  renderCrud<'talleres', Taller>(ctx.main, talleresView(ctx.user));
}

initTalleresController();
