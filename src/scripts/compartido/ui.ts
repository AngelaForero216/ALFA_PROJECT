import { ROUTE_ACCESS, logout, requireAuth } from './auth';
import type { DashboardContext, MountDashboardOptions, SessionUser } from './types';

/* =========================================================
   ALFA — Utilidades de UI compartidas (sidebar, toast, modal)
   ========================================================= */

/** Pinta un mensaje flotante temporal. */
export function toast(message: string, type?: 'success' | 'error'): void {
  const el = document.createElement('div');
  el.className = 'toast ' + (type || 'success');
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2800);
}

/** Formatea valores en COP. */
export function money(n: number): string {
  return '$ ' + Number(n || 0).toLocaleString('es-CO');
}

interface SidebarItem {
  slug: string;
  label: string;
  href: string;
}

/**
 * Renderiza la sidebar del dashboard según el rol del usuario.
 * Todas las páginas (usuarios, motocicletas, talleres, mantenimiento,
 * citas, cotizaciones, pagos, perfil) son parte del mismo proyecto y
 * viven en la raíz, así que estos enlaces siempre funcionan.
 */
function renderSidebar(user: SessionUser, activeSlug: string): string {
  const items: SidebarItem[] = [
    { slug: 'dashboard', label: 'Panel', href: 'dashboard.html' },
    { slug: 'usuarios', label: 'Usuarios', href: 'usuarios.html' },
    { slug: 'motocicletas', label: 'Motocicletas', href: 'motocicletas.html' },
    { slug: 'talleres', label: 'Talleres', href: 'talleres.html' },
    { slug: 'mantenimiento', label: 'Mantenimiento', href: 'mantenimiento.html' },
    { slug: 'citas', label: 'Citas', href: 'citas.html' },
    { slug: 'cotizaciones', label: 'Cotizaciones', href: 'cotizaciones.html' },
    { slug: 'pagos', label: 'Pagos', href: 'pagos.html' },
    { slug: 'perfil', label: 'Mi perfil', href: 'perfil.html' },
  ];
  const allowed = ROUTE_ACCESS[user.role] || [];
  const links = items
    .map((it) => {
      const can = allowed.includes(it.slug);
      const cls = (it.slug === activeSlug ? 'active ' : '') + (can ? '' : 'disabled');
      const href = can ? it.href : '#';
      return `<a href="${href}" class="${cls.trim()}" title="${can ? '' : 'Sin permisos'}">${it.label}</a>`;
    })
    .join('');

  return `
  <aside class="sidebar">
    <a href="dashboard.html" class="brand">
      <img src="/logo-alfa.png" alt="ALFA">
      <span>ALFA</span>
    </a>
    <nav>${links}</nav>
    <div class="user-card">
      <div class="avatar">${user.iniciales}</div>
      <div>
        <div class="name">${user.nombre}</div>
        <div class="role">${user.role}</div>
      </div>
    </div>
    <button class="btn btn-outline logout" id="btn-logout">Cerrar sesión</button>
  </aside>`;
}

/** Renderiza la topbar con título y badge de rol. */
function renderTopbar(user: SessionUser, title: string, subtitle?: string): string {
  return `
  <header class="topbar">
    <div class="title">
      <h1 class="gold-gradient">${title}</h1>
      <p>${subtitle || ''}</p>
    </div>
    <div class="right">
      <span class="role-badge">${user.role}</span>
    </div>
  </header>`;
}

/** Monta el layout base del dashboard: sidebar + topbar + main. */
export function mountDashboard(opts: MountDashboardOptions): DashboardContext | null {
  const user = requireAuth(opts.slug);
  if (!user) return null;

  document.body.innerHTML = `
    <div class="dash">
      ${renderSidebar(user, opts.slug)}
      <div>
        ${renderTopbar(user, opts.title, opts.subtitle || '')}
        <main class="main" id="alfa-main"></main>
      </div>
    </div>`;

  document.getElementById('btn-logout')?.addEventListener('click', logout);

  const main = document.getElementById('alfa-main');
  if (!main) return null;
  return { user, main };
}
