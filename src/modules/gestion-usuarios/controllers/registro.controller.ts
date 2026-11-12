import { getSession, login, registerUser } from '../../../scripts/compartido/auth';
import { toast } from '../../../scripts/compartido/ui';

export function initRegistroController(): void {
  if (getSession()) {
    window.location.href = 'dashboard.html';
    return;
  }

  const form = document.getElementById('registro-form') as HTMLFormElement | null;
  const nombreEl = document.getElementById('nombre') as HTMLInputElement | null;
  const emailEl = document.getElementById('email') as HTMLInputElement | null;
  const telefonoEl = document.getElementById('telefono') as HTMLInputElement | null;
  const passEl = document.getElementById('password') as HTMLInputElement | null;
  const pass2El = document.getElementById('password2') as HTMLInputElement | null;

  form?.addEventListener('submit', (e) => {
    e.preventDefault();

    if (passEl?.value !== pass2El?.value) {
      toast('Las contraseñas no coinciden', 'error');
      return;
    }

    const result = registerUser({
      nombre: nombreEl?.value || '',
      email: emailEl?.value || '',
      telefono: telefonoEl?.value || '',
      password: passEl?.value || '',
    });

    if (!result.ok) {
      toast(result.error, 'error');
      return;
    }

    login(result.user.email, result.user.password);
    toast('Cuenta creada. ¡Bienvenido, ' + result.user.nombre + '!');

    setTimeout(() => {
      window.location.href = 'dashboard.html';
    }, 500);
  });
}

initRegistroController();
