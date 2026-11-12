import { getSession, login } from '../../../scripts/compartido/auth';
import { toast } from '../../../scripts/compartido/ui';

export function initLoginController(): void {
  if (getSession()) {
    window.location.href = 'dashboard.html';
    return;
  }

  const form = document.getElementById('login-form') as HTMLFormElement | null;
  const emailEl = document.getElementById('email') as HTMLInputElement | null;
  const passEl = document.getElementById('password') as HTMLInputElement | null;

  document.querySelectorAll<HTMLElement>('.demo-row').forEach((row) => {
    row.addEventListener('click', () => {
      if (emailEl) emailEl.value = row.getAttribute('data-email') || '';
      if (passEl) passEl.value = row.getAttribute('data-pass') || '';
    });
  });

  form?.addEventListener('submit', (e) => {
    e.preventDefault();

    const user = login(emailEl?.value.trim() || '', passEl?.value || '');

    if (!user) {
      toast('Credenciales inválidas', 'error');
      return;
    }

    toast('Bienvenido, ' + user.nombre);

    setTimeout(() => {
      window.location.href = 'dashboard.html';
    }, 400);
  });
}

initLoginController();
