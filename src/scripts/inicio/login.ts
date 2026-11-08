import { getSession, login } from '../compartido/auth';
import { toast } from '../compartido/ui';

/* Lógica de la pantalla de inicio de sesión. */

// Si ya hay sesión activa, redirige directo al dashboard.
if (getSession()) {
  window.location.href = 'dashboard.html';
} else {
  const form = document.getElementById('login-form') as HTMLFormElement | null;
  const emailEl = document.getElementById('email') as HTMLInputElement | null;
  const passEl = document.getElementById('password') as HTMLInputElement | null;

  // Atajos con las cuentas demo.
  document.querySelectorAll<HTMLElement>('.demo-row').forEach((row) => {
    row.addEventListener('click', () => {
      if (emailEl) emailEl.value = row.getAttribute('data-email') || '';
      if (passEl) passEl.value = row.getAttribute('data-pass') || '';
    });
  });

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const u = login(emailEl?.value.trim() || '', passEl?.value || '');
    if (!u) {
      toast('Credenciales inválidas', 'error');
      return;
    }
    toast('Bienvenido, ' + u.nombre);
    setTimeout(() => {
      window.location.href = 'dashboard.html';
    }, 400);
  });
}
