import type { SessionUser } from '../models/usuario.model';

export function perfilView(user: SessionUser): string {
  return `
    <section class="panel metal-panel" style="max-width:560px">
      <div style="display:flex;gap:1.25rem;align-items:center;margin-bottom:1.5rem">
        <div style="width:72px;height:72px;border-radius:50%;
                    background:linear-gradient(135deg,var(--gold),var(--wine));
                    color:var(--onyx);font-family:var(--font-display);font-size:1.8rem;
                    display:flex;align-items:center;justify-content:center">${user.iniciales}</div>
        <div>
          <h3 style="margin:0">${user.nombre}</h3>
          <p class="text-muted" style="margin:.2rem 0 0">${user.email}</p>
        </div>
      </div>
      <div class="modal-grid">
        <div><label style="font-size:.75rem;color:var(--gold)">ROL</label>
             <div style="text-transform:capitalize">${user.role}</div></div>
        <div><label style="font-size:.75rem;color:var(--gold)">CORREO</label>
             <div>${user.email}</div></div>
        ${user.clienteNombre ? `<div class="full"><label style="font-size:.75rem;color:var(--gold)">CLIENTE</label><div>${user.clienteNombre}</div></div>` : ''}
        ${user.tallerNombre ? `<div class="full"><label style="font-size:.75rem;color:var(--gold)">TALLER</label><div>${user.tallerNombre}</div></div>` : ''}
      </div>
      <div class="modal-actions" style="justify-content:flex-start;margin-top:1.5rem">
        <button class="btn btn-wine" id="btn-perfil-logout">Cerrar sesión</button>
      </div>
    </section>`;
}
