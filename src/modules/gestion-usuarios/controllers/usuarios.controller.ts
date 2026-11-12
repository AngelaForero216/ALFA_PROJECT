import { renderCrud } from '../../../scripts/compartido/crud';
import { mountDashboard } from '../../../scripts/compartido/ui';
import { usuariosView } from '../views/usuarios.view';

export function initUsuariosController(): void {
  const ctx = mountDashboard({
    slug: 'usuarios',
    title: 'Usuarios',
    subtitle: 'Gestión global de cuentas del sistema',
  });

  if (!ctx) return;

  renderCrud(ctx.main, usuariosView(ctx.user));
}

initUsuariosController();
