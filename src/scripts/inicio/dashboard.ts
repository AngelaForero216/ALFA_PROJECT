import { filterByRole } from '../compartido/auth';
import { ALERTA_KM, getStore } from '../compartido/data';
import { money, mountDashboard, toast } from '../compartido/ui';

/* =========================================================
   ALFA — Panel principal según el rol activo.
   ========================================================= */

const ctx = mountDashboard({
  slug: 'dashboard',
  title: 'Panel ALFA',
  subtitle: 'Resumen ejecutivo del sistema',
});

if (ctx) {
  const { user, main } = ctx;

  // Aviso si fue redirigido por falta de permisos.
  if (new URLSearchParams(location.search).get('denied') === '1') {
    toast('No tienes permisos para esa sección', 'error');
  }

  // Carga de datos según el rol.
  const motos = filterByRole(getStore('motocicletas'), user, 'motocicletas');
  const citas = filterByRole(getStore('citas'), user, 'citas');
  const mant = filterByRole(getStore('mantenimientos'), user, 'mantenimiento');
  const pagos = filterByRole(getStore('pagos'), user, 'pagos');

  // Alertas preventivas por kilometraje.
  const alertas = motos
    .filter((m) => m.kilometraje >= ALERTA_KM)
    .map((m) => ({
      titulo: 'Mantenimiento preventivo recomendado',
      msg: `Moto ${m.placa} (${m.marca} ${m.modelo}) supera los ${ALERTA_KM.toLocaleString('es-CO')} km (${m.kilometraje.toLocaleString('es-CO')} km).`,
      meta: m.propietario,
    }));

  const citasPendientes = citas.filter((c) => c.estado === 'Pendiente' || c.estado === 'Confirmada');

  // ===== KPIs por rol =====
  let kpis: { label: string; value: string | number }[] = [];
  if (user.role === 'admin') {
    kpis = [
      { label: 'Usuarios', value: getStore('usuarios').length },
      { label: 'Motocicletas', value: motos.length },
      { label: 'Talleres', value: getStore('talleres').length },
      { label: 'Citas', value: citas.length },
      { label: 'Ingresos', value: money(pagos.reduce((s, p) => s + p.monto, 0)) },
      { label: 'Alertas', value: alertas.length },
    ];
  } else if (user.role === 'motociclista') {
    kpis = [
      { label: 'Mis motos', value: motos.length },
      { label: 'Mis citas', value: citas.length },
      { label: 'Mantenimientos', value: mant.length },
      { label: 'Pagos realizados', value: money(pagos.filter((p) => p.estado === 'Pagado').reduce((s, p) => s + p.monto, 0)) },
      { label: 'Alertas KM', value: alertas.length },
    ];
  } else {
    // taller
    kpis = [
      { label: 'Citas del taller', value: citas.length },
      { label: 'Mantenimientos', value: mant.length },
      { label: 'Cotizaciones', value: filterByRole(getStore('cotizaciones'), user, 'cotizaciones').length },
      { label: 'Ingresos del taller', value: money(pagos.reduce((s, p) => s + p.monto, 0)) },
    ];
  }

  const kpiHtml = `<div class="kpis">${kpis
    .map(
      (k) => `
    <div class="kpi metal-panel">
      <div class="label">${k.label}</div>
      <div class="value">${k.value}</div>
    </div>`
    )
    .join('')}</div>`;

  // ===== Alertas =====
  const alertHtml = `
    <section class="panel metal-panel">
      <div class="panel-head"><h3>Notificaciones y alertas</h3></div>
      <div class="alerts-list">
        ${
          alertas.length === 0 && citasPendientes.length === 0
            ? `<p class="text-muted">Sin alertas activas.</p>`
            : ''
        }
        ${alertas
          .map(
            (a) => `
          <div class="alert-item warn">
            <div><div class="msg"><b>${a.titulo}</b></div><div class="meta">${a.msg}</div></div>
            <div class="meta">${a.meta || ''}</div>
          </div>`
          )
          .join('')}
        ${citasPendientes
          .slice(0, 5)
          .map(
            (c) => `
          <div class="alert-item">
            <div><div class="msg">Cita ${c.estado.toLowerCase()}: ${c.servicio}</div><div class="meta">${c.cliente} — ${c.taller}</div></div>
            <div class="meta">${c.fecha}</div>
          </div>`
          )
          .join('')}
      </div>
    </section>`;

  // ===== Próximas citas =====
  const proxHtml = `
    <section class="panel metal-panel">
      <div class="panel-head"><h3>Próximas citas</h3>
        <a class="btn btn-outline" href="citas.html">Ver todas</a></div>
      <div class="table-wrap">
        <table class="data">
          <thead><tr><th>Cliente</th><th>Servicio</th><th>Taller</th><th>Fecha</th><th>Estado</th></tr></thead>
          <tbody>
            ${
              citas
                .slice(0, 6)
                .map(
                  (c) => `
              <tr>
                <td>${c.cliente}</td><td>${c.servicio}</td><td>${c.taller}</td>
                <td>${c.fecha}</td>
                <td><span class="status-pill ${c.estado === 'Finalizada' ? 'status-ok' : c.estado === 'Cancelada' ? 'status-bad' : ''}">${c.estado}</span></td>
              </tr>`
                )
                .join('') || `<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:1rem">Sin citas</td></tr>`
            }
          </tbody>
        </table>
      </div>
    </section>`;

  main.innerHTML = kpiHtml + alertHtml + proxHtml;
}
