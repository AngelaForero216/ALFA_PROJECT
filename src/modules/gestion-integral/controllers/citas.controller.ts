import { renderCrud } from '../../../scripts/compartido/crud';
import { mountDashboard } from '../../../scripts/compartido/ui';
import { citasView } from '../views/citas.view';
import type { Cita } from '../models/cita.model';

export function initCitasController(): void {
  const ctx = mountDashboard({
    slug: 'citas',
    title: 'Citas',
    subtitle: 'Agenda de visitas a los talleres',
  });

  if (!ctx) return;

  renderCrud<'citas', Cita>(
    ctx.main,
    citasView(ctx.user),
  );
}

initCitasController();
