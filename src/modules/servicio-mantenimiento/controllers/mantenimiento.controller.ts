import { renderCrud } from '../../../scripts/compartido/crud';
import { mountDashboard } from '../../../scripts/compartido/ui';
import { mantenimientoView } from '../views/mantenimiento.view';
import type { Mantenimiento } from '../models/mantenimiento.model';

export function initMantenimientoController(): void {
  const ctx = mountDashboard({
    slug: 'mantenimiento',
    title: 'Mantenimiento',
    subtitle: 'Órdenes de servicio y seguimiento',
  });

  if (!ctx) return;

  renderCrud<'mantenimientos', Mantenimiento>(
    ctx.main,
    mantenimientoView(ctx.user),
  );
}

initMantenimientoController();
