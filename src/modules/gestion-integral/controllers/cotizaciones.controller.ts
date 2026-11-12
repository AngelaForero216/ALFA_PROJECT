import { renderCrud } from '../../../scripts/compartido/crud';
import { mountDashboard } from '../../../scripts/compartido/ui';
import { cotizacionesView } from '../views/cotizaciones.view';
import type { Cotizacion } from '../models/cotizacion.model';

export function initCotizacionesController(): void {
  const ctx = mountDashboard({
    slug: 'cotizaciones',
    title: 'Cotizaciones',
    subtitle: 'Presupuestos de servicio',
  });

  if (!ctx) return;

  renderCrud<'cotizaciones', Cotizacion>(
    ctx.main,
    cotizacionesView(ctx.user),
  );
}

initCotizacionesController();
