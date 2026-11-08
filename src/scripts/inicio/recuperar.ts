import { emailExists, resetPassword } from '../compartido/auth';
import { toast } from '../compartido/ui';

/* =========================================================
   Recuperar contraseña — flujo de demo en 2 pasos:
   1) el usuario escribe su correo; si existe, se muestra el paso 2.
   2) define una contraseña nueva, que queda guardada en este navegador.

   Nota: al no haber todavía un backend con envío de correos, no se
   verifica identidad más allá de que el correo exista en el sistema.
   Cuando se conecte Node + PostgreSQL, este paso debe reemplazarse por
   un token de recuperación enviado por correo real.
   ========================================================= */

const form = document.getElementById('recuperar-form') as HTMLFormElement | null;
const sub = document.getElementById('recuperar-sub');
const pasoEmail = document.getElementById('paso-email');
const pasoPassword = document.getElementById('paso-password');
const emailEl = document.getElementById('email') as HTMLInputElement | null;
const passEl = document.getElementById('password') as HTMLInputElement | null;
const pass2El = document.getElementById('password2') as HTMLInputElement | null;
const btnGuardar = document.getElementById('btn-guardar');

let correoConfirmado = '';

form?.addEventListener('submit', (e) => {
  e.preventDefault();
  const email = emailEl?.value.trim() || '';
  if (!emailExists(email)) {
    toast('No encontramos una cuenta con ese correo', 'error');
    return;
  }
  correoConfirmado = email;
  if (pasoEmail) pasoEmail.style.display = 'none';
  if (pasoPassword) pasoPassword.style.display = 'block';
  if (sub) sub.textContent = 'Cuenta encontrada: ' + email;
});

btnGuardar?.addEventListener('click', () => {
  if (passEl?.value !== pass2El?.value) {
    toast('Las contraseñas no coinciden', 'error');
    return;
  }
  if (!passEl?.value || passEl.value.length < 6) {
    toast('La contraseña debe tener al menos 6 caracteres', 'error');
    return;
  }
  const ok = resetPassword(correoConfirmado, passEl.value);
  if (!ok) {
    toast('No se pudo actualizar la contraseña', 'error');
    return;
  }
  toast('Contraseña actualizada. Ya puedes iniciar sesión.');
  setTimeout(() => {
    window.location.href = 'login.html';
  }, 700);
});
