import { renderCrud } from '../../../scripts/compartido/crud';
import { mountDashboard } from '../../../scripts/compartido/ui';
import { pagosView } from '../views/pagos.view';
import type { Pago } from '../models/pago.model';

export function initPagosController(): void {
  const ctx = mountDashboard({
    slug: 'pagos',
    title: 'Pagos',
    subtitle: 'Registro de pagos por servicio',
  });

  if (!ctx) return;

  renderCrud<'pagos', Pago>(
    ctx.main,
    pagosView(ctx.user),
  );
}

initPagosController();
