import { logout } from '../../../scripts/compartido/auth';
import { mountDashboard } from '../../../scripts/compartido/ui';
import { perfilView } from '../views/perfil.view';

export function initPerfilController(): void {
  const ctx = mountDashboard({
    slug: 'perfil',
    title: 'Mi perfil',
    subtitle: 'Información de la cuenta',
  });

  if (!ctx) return;

  ctx.main.innerHTML = perfilView(ctx.user);

  document
    .getElementById('btn-perfil-logout')
    ?.addEventListener('click', logout);
}

initPerfilController();
