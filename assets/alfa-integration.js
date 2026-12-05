/* Conecta las pantallas ALFA existentes con la API MVC. No guarda contraseñas en el navegador. */
(function () {
  'use strict';

  const API = '/api';
  const ROLES = ['ADMINISTRADOR', 'MOTERO', 'TALLER'];
  const ESTADOS = ['ACTIVO', 'INACTIVO'];
  const token = () => localStorage.getItem('alfaToken') || '';
  const sesion = () => {
    try { return JSON.parse(localStorage.getItem('alfaSession') || 'null'); } catch { return null; }
  };
  const escapar = (valor) => String(valor ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  async function pedir(ruta, opciones = {}) {
    const encabezados = { 'Content-Type': 'application/json', ...(opciones.headers || {}) };
    if (token()) encabezados.Authorization = `Bearer ${token()}`;
    let respuesta;
    try { respuesta = await fetch(`${API}${ruta}`, { ...opciones, headers: encabezados }); }
    catch { throw new Error('No se pudo conectar con ALFA. Comprueba que el servidor esté iniciado.'); }
    const cuerpo = await respuesta.json().catch(() => ({}));
    if (!respuesta.ok) {
      if (respuesta.status === 401 && token()) {
        localStorage.removeItem('alfaToken');
        localStorage.removeItem('alfaSession');
      }
      throw new Error(cuerpo.mensaje || 'La solicitud no pudo completarse.');
    }
    return cuerpo.datos;
  }

  function cerrarLogin() {
    const modal = document.getElementById('loginModalOverlay');
    modal?.classList.add('hidden');
    modal?.classList.remove('flex');
  }

  function aplicarNavegacion() {
    const nav = document.querySelector('.alfa-nav');
    if (!nav) return;
    nav.querySelectorAll('button[data-view]').forEach(b => {
      b.style.display = b.dataset.view === 'motos' ? '' : 'none';
    });
    const usuarios = nav.querySelector('[data-alfa-users]');
    if (usuarios) usuarios.style.display = sesion()?.role === 'ADMINISTRADOR' ? '' : 'none';
  }

  function mostrarTablero() {
    const usuario = sesion();
    if (!usuario || !token()) return;
    const navegacionPublica = document.querySelector('header nav');
    if (navegacionPublica) navegacionPublica.style.display = 'none';
    document.querySelector('main.w-full')?.classList.add('hidden');
    document.getElementById('alfa-dashboard')?.classList.remove('hidden');
    document.getElementById('headerLoginBtn')?.classList.add('hidden');
    const rol = document.getElementById('dash-role');
    if (rol) rol.textContent = `${usuario.role} - ${usuario.name}`;
    aplicarNavegacion();
    const moduloInicial = new URLSearchParams(window.location.search).get('modulo');
    if (moduloInicial === 'usuarios' && usuario.role === 'ADMINISTRADOR') {
      marcarModuloActivo('usuarios');
      pintarUsuarios();
    } else {
      marcarModuloActivo('motos');
      mostrarMotosDashboard();
    }
  }

  function marcarModuloActivo(modulo) {
    document.querySelectorAll('.alfa-nav button').forEach(b => {
      b.classList.toggle('active', b.dataset.view === modulo || (modulo === 'usuarios' && b.hasAttribute('data-alfa-users')));
    });
  }

  async function mostrarMotosDashboard() {
    const host = document.getElementById('dash-content');
    if (!host) return;
    const rol = sesion()?.role;
    host.innerHTML = '<div class="alfa-title">Gestión de Motos</div><p class="alfa-sub">Cargando motocicletas e historial…</p>';
    try {
      const motos = await pedir('/motos');
      const historiales = await Promise.all(motos.map(async moto => {
        try { return [String(moto.id), await pedir(`/motos/${moto.id}/historial`)]; }
        catch { return [String(moto.id), null]; }
      }));
      const porMoto = Object.fromEntries(historiales);
      const opciones = (valores, etiqueta) => `<option value="">${etiqueta}</option>${[...new Set(valores.filter(Boolean).map(String))].sort((a,b)=>a.localeCompare(b,'es')).map(v=>`<option value="${escapar(v)}">${escapar(v)}</option>`).join('')}`;
      host.innerHTML = `<div class="alfa-title">Gestión de Motos</div><p class="alfa-sub">${rol === 'ADMINISTRADOR' ? 'Todos los vehículos registrados en ALFA.' : 'Tus motocicletas, historial y alertas de mantenimiento.'}</p><div class="alfa-panel" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;align-items:end"><label style="display:grid;gap:5px;color:#c9a24a;font-size:11px">Buscar<input id="alfaMotoBuscar" type="search" placeholder="Placa, modelo, propietario o serial" style="background:#0b0b0b;border:1px solid #444;color:#eee;padding:9px;border-radius:6px"></label><label style="display:grid;gap:5px;color:#c9a24a;font-size:11px">Marca<select id="alfaMotoMarca" style="background:#0b0b0b;border:1px solid #444;color:#eee;padding:9px;border-radius:6px">${opciones(motos.map(m=>m.marca),'Todas las marcas')}</select></label><label style="display:grid;gap:5px;color:#c9a24a;font-size:11px">Año<select id="alfaMotoAnio" style="background:#0b0b0b;border:1px solid #444;color:#eee;padding:9px;border-radius:6px">${opciones(motos.map(m=>m.anio),'Todos los años')}</select></label>${rol === 'ADMINISTRADOR' ? `<label style="display:grid;gap:5px;color:#c9a24a;font-size:11px">Propietario<select id="alfaMotoPropietario" style="background:#0b0b0b;border:1px solid #444;color:#eee;padding:9px;border-radius:6px">${opciones(motos.map(m=>m.propietario),'Todos los propietarios')}</select></label>` : ''}<label style="display:grid;gap:5px;color:#c9a24a;font-size:11px">Estado<select id="alfaMotoEstado" style="background:#0b0b0b;border:1px solid #444;color:#eee;padding:9px;border-radius:6px">${opciones(motos.map(m=>m.estado),'Todos los estados')}</select></label><button type="button" class="alfa-btn ghost" id="alfaMotoLimpiar">LIMPIAR FILTROS</button></div><div class="alfa-panel" style="overflow:auto"><table class="alfa-table"><thead><tr><th>Propietario</th><th>Moto</th><th>Año</th><th>Placa</th><th>Estado</th><th>Historial y avisos</th></tr></thead><tbody id="alfaMotosDashboardRows">${motos.map(m => {
        const alertas = porMoto[String(m.id)]?.alertas || [];
        const textoBoton = alertas.some(a => a.nivel === 'VENCIDO') ? '⚠ VER ALERTA E HISTORIAL' : alertas.length ? '🔔 MANTENIMIENTO PRÓXIMO' : 'VER HISTORIAL';
        const buscar = `${m.placa} ${m.marca} ${m.modelo} ${m.propietario} ${m.serial_chasis || ''}`.toLowerCase();
        return `<tr data-dashboard-moto-row data-buscar="${escapar(buscar)}" data-marca="${escapar(m.marca)}" data-anio="${escapar(m.anio)}" data-estado="${escapar(m.estado)}" data-propietario="${escapar(m.propietario)}"><td>${escapar(m.propietario)}</td><td>${escapar(`${m.marca} ${m.modelo}`)}</td><td>${escapar(m.anio)}</td><td>${escapar(m.placa)}</td><td><span class="pill">${escapar(m.estado)}</span></td><td><button type="button" class="alfa-btn ghost" data-dashboard-history="${m.id}">${textoBoton}</button></td></tr>`;
      }).join('') || '<tr><td colspan="6">No hay motos registradas para este perfil.</td></tr>'}<tr id="alfaMotoSinResultados" hidden><td colspan="6">No hay motos que coincidan con esos filtros.</td></tr></tbody></table></div><div class="alfa-actions"><button class="alfa-btn" id="alfaOpenMotoModule">ABRIR MÓDULO COMPLETO</button></div>`;
      const filas = [...host.querySelectorAll('[data-dashboard-moto-row]')];
      const buscar = host.querySelector('#alfaMotoBuscar');
      const marca = host.querySelector('#alfaMotoMarca');
      const anio = host.querySelector('#alfaMotoAnio');
      const propietario = host.querySelector('#alfaMotoPropietario');
      const estado = host.querySelector('#alfaMotoEstado');
      const sinResultados = host.querySelector('#alfaMotoSinResultados');
      const aplicarFiltros = () => {
        const texto = buscar.value.trim().toLowerCase();
        let visibles = 0;
        filas.forEach(fila => {
          const coincide = fila.dataset.buscar.includes(texto) && (!marca.value || fila.dataset.marca === marca.value) && (!anio.value || fila.dataset.anio === anio.value) && (!propietario?.value || fila.dataset.propietario === propietario.value) && (!estado.value || fila.dataset.estado === estado.value);
          fila.hidden = !coincide;
          if (!coincide && fila.nextElementSibling?.classList.contains('alfa-history-row')) fila.nextElementSibling.remove();
          if (coincide) visibles += 1;
        });
        sinResultados.hidden = visibles > 0 || filas.length === 0;
      };
      [buscar, marca, anio, propietario, estado].filter(Boolean).forEach(control => control.addEventListener(control === buscar ? 'input' : 'change', aplicarFiltros));
      host.querySelector('#alfaMotoLimpiar').addEventListener('click', () => { [buscar, marca, anio, propietario, estado].filter(Boolean).forEach(control => { control.value = ''; }); aplicarFiltros(); });
      host.querySelector('#alfaMotosDashboardRows').addEventListener('click', async event => {
        const button = event.target.closest('[data-dashboard-history]');
        if (!button) return;
        const moto = motos.find(item => String(item.id) === button.dataset.dashboardHistory);
        if (moto) await abrirHistorial(moto, button.closest('tr'), 6);
      });
      host.querySelector('#alfaOpenMotoModule').addEventListener('click', () => { window.location.href = 'modulo-gestion-motos/gestion-motos.html'; });
    } catch (e) {
      host.innerHTML = `<div class="alfa-title">Gestión de Motos</div><div class="alfa-panel">${escapar(e.message)}</div>`;
    }
  }
  function guardarSesion(datos) {
    const u = datos.usuario;
    localStorage.setItem('alfaToken', datos.token);
    localStorage.setItem('alfaSession', JSON.stringify({ id: u.id, name: u.nombre, email: u.correo, role: u.rol }));
    mostrarTablero();
    cerrarLogin();
  }

  async function ingresar() {
    const correo = document.getElementById('hubUsername')?.value.trim();
    const clave = document.getElementById('hubPassword')?.value;
    const boton = document.getElementById('igniteMasterBtn');
    if (!correo || !clave) return alert('Escribe tu correo y contraseña.');
    if (boton?.disabled) return;
    if (boton) boton.disabled = true;
    try {
      const datos = await pedir('/autenticacion/login', { method: 'POST', body: JSON.stringify({ correo, clave }) });
      if (typeof window.alfaAnimarIngreso === 'function') await window.alfaAnimarIngreso(datos.usuario.rol);
      guardarSesion(datos);
    } catch (e) {
      if (boton) boton.disabled = false;
      alert(e.message);
    }
  }
  document.addEventListener('click', (event) => {
    if (!event.target.closest('#igniteMasterBtn')) return;
    event.preventDefault(); event.stopImmediatePropagation(); ingresar();
  }, true);

  document.addEventListener('click', event => {
    const button = event.target.closest('.alfa-nav button[data-view]');
    if (!button) return;
    event.preventDefault(); event.stopImmediatePropagation();
    aplicarNavegacion();
    marcarModuloActivo('motos');
    mostrarMotosDashboard();
  }, true);

function sincronizarTipoRegistro(rolForzado) {
  const selector = document.getElementById('alfaRegisterAccountType');
  const bloqueTaller = document.getElementById('alfaTallerFields');
  const submitBtn = document.getElementById('alfaRegisterSubmitBtn');
  const inputTaller = document.querySelector('#registerForm input[name="workshopName"]');
  const plateMotero = document.getElementById('regPlateMotero');
  const plateTaller = document.getElementById('regPlateTaller');
  if (!selector) return;
  if (rolForzado === 'MOTERO' || rolForzado === 'TALLER') {
    selector.value = rolForzado;
  }
  const esTaller = String(selector.value || 'MOTERO').toUpperCase() === 'TALLER';
  plateMotero?.classList.toggle('profile-selected', !esTaller);
  plateTaller?.classList.toggle('profile-selected', esTaller);
  if (bloqueTaller) bloqueTaller.style.display = esTaller ? 'grid' : 'none';
  if (inputTaller) inputTaller.required = esTaller;
  if (submitBtn) {
    submitBtn.textContent = esTaller ? 'CREAR CUENTA TALLER' : 'CREAR CUENTA MOTERO';
    if (esTaller) {
      submitBtn.style.borderColor = '#38bdf8';
      submitBtn.style.background = 'linear-gradient(90deg, #0284c7, #38bdf8, #0284c7)';
      submitBtn.style.color = '#06131a';
      submitBtn.style.boxShadow = '0 0 22px rgba(56, 189, 248, 0.72), 0 0 8px rgba(125, 211, 252, 0.45)';
    } else {
      submitBtn.style.borderColor = '#ff557a';
      submitBtn.style.background = 'linear-gradient(90deg, #be123c, #e11d48, #be123c)';
      submitBtn.style.color = '#fff1f2';
      submitBtn.style.boxShadow = '0 0 22px rgba(225, 29, 72, 0.72), 0 0 8px rgba(255, 85, 122, 0.45)';
    }
  }
}

document.addEventListener('click', (event) => {
  const placa = event.target.closest('[data-reg-role]');
  if (!placa) return;
  event.preventDefault();
  sincronizarTipoRegistro(placa.dataset.regRole);
}, true);

document.addEventListener('change', (event) => {
  if (event.target?.id === 'alfaRegisterAccountType') sincronizarTipoRegistro();
}, true);

document.addEventListener('DOMContentLoaded', () => sincronizarTipoRegistro());

document.addEventListener('submit', async (event) => {
  const form = event.target;
  if (!form || form.id !== 'registerForm') return;
  event.preventDefault();
  event.stopImmediatePropagation();
  const f = new FormData(form);
  const clave = f.get('pass');
  if (clave !== f.get('pass2')) return alert('Las contraseñas no coinciden.');
  const tipoCuenta = String(f.get('accountType') || 'MOTERO').toUpperCase();
  const payload = {
    tipoCuenta,
    nombre: f.get('name'),
    correo: f.get('email'),
    documento: f.get('doc'),
    telefono: f.get('phone'),
    clave
  };
  if (tipoCuenta === 'TALLER') {
    payload.nombreLocal = f.get('workshopName');
    payload.tipoTaller = f.get('workshopType');
    payload.direccion = f.get('workshopAddress');
    payload.telefonoLocal = f.get('workshopPhone');
  }
  try {
    await pedir('/autenticacion/registro', { method: 'POST', body: JSON.stringify(payload) });
    guardarSesion(await pedir('/autenticacion/login', { method: 'POST', body: JSON.stringify({ correo: f.get('email'), clave }) }));
    document.getElementById('registerModal')?.classList.remove('open');
    alert(tipoCuenta === 'TALLER' ? 'Cuenta TALLER y local registrados correctamente.' : 'Cuenta MOTERO creada correctamente.');
  } catch (e) {
    alert(e.message);
  }
}, true);

  const cerrarSesionAnterior = window.logoutAlfa;
  if (cerrarSesionAnterior && !cerrarSesionAnterior.__alfaTokenWrapped) {
    const cerrarSesion = function () {
      localStorage.removeItem('alfaToken');
      return cerrarSesionAnterior.apply(this, arguments);
    };
    cerrarSesion.__alfaTokenWrapped = true;
    window.logoutAlfa = cerrarSesion;
  }

  function abrirDialogo(titulo, campos, valores, guardar) {
    document.getElementById('alfaCrudDialog')?.remove();
    const dialog = document.createElement('dialog');
    dialog.id = 'alfaCrudDialog';
    dialog.style.cssText = 'width:min(640px,94vw);max-height:90vh;overflow:auto;background:#171717;color:#eee;border:1px solid #c9a24a;border-radius:12px;padding:22px;box-shadow:0 24px 70px #000';
    dialog.innerHTML = `<form method="dialog" id="alfaCrudForm"><h2 style="font-size:22px;margin:0 0 18px;color:#ebc165">${escapar(titulo)}</h2><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px">${campos.map(c => {
      const value = valores?.[c.key] ?? '';
      if (c.options) return `<label style="display:grid;gap:5px">${escapar(c.label)}<select name="${escapar(c.key)}" ${c.required ? 'required' : ''} style="background:#0e0e0e;border:1px solid #555;padding:9px;color:#eee">${c.options.map(o => `<option value="${escapar(o.value)}" ${String(value) === String(o.value) ? 'selected' : ''}>${escapar(o.label)}</option>`).join('')}</select></label>`;
      return `<label style="display:grid;gap:5px">${escapar(c.label)}<input name="${escapar(c.key)}" type="${c.type || 'text'}" value="${escapar(value)}" ${c.required ? 'required' : ''} ${c.min ? `min="${c.min}"` : ''} ${c.max ? `max="${c.max}"` : ''} ${c.placeholder ? `placeholder="${escapar(c.placeholder)}"` : ''} style="background:#0e0e0e;border:1px solid #555;padding:9px;color:#eee"></label>`;
    }).join('')}</div><div style="display:flex;justify-content:flex-end;gap:10px;margin-top:20px"><button type="button" data-alfa-cancel class="alfa-btn ghost">Cancelar</button><button id="alfaCrudSave" class="alfa-btn">Guardar</button></div></form>`;
    document.body.append(dialog);
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    dialog.querySelector('[data-alfa-cancel]').addEventListener('click', () => dialog.close());
    dialog.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const button = dialog.querySelector('#alfaCrudSave'); button.disabled = true;
      try { const d = Object.fromEntries(new FormData(e.currentTarget)); await guardar(d); dialog.close(); }
      catch (err) { alert(err.message); button.disabled = false; }
    });
    dialog.showModal();
  }

  function activarNavegacionUsuarios() {
    const nav = document.querySelector('.alfa-nav');
    if (!nav || nav.querySelector('[data-alfa-users]')) return;
    const button = document.createElement('button');
    button.type = 'button'; button.dataset.alfaUsers = 'true';
    button.textContent = '👥 Gestión de Usuarios';
    button.addEventListener('click', () => {
      if (sesion()?.role !== 'ADMINISTRADOR') return;
      marcarModuloActivo('usuarios');
      pintarUsuarios();
    });
    nav.insertBefore(button, nav.querySelector('[data-view="motos"]')?.nextSibling || null);
    aplicarNavegacion();
  }

  const camposUsuario = (editando, usuario) => [
    { key: 'nombre', label: 'Nombre completo', required: true },
    { key: 'documento', label: 'Documento', required: true },
    { key: 'correo', label: 'Correo', type: 'email', required: true },
    { key: 'telefono', label: 'Teléfono' },
    { key: 'rol', label: 'Perfil', required: true, options: ROLES.map(v => ({ value: v, label: v })) },
    { key: 'estado', label: 'Estado', required: true, options: ESTADOS.map(v => ({ value: v, label: v })) },
    { key: 'clave', label: editando ? 'Nueva contraseña (opcional)' : 'Contraseña (mínimo 10 caracteres)', type: 'password', required: !editando, placeholder: editando ? 'Dejar vacía para conservarla' : '' }
  ];

  async function pintarUsuarios() {
    const host = document.getElementById('dash-content');
    if (!host) return;
    host.innerHTML = '<div class="alfa-title">Gestión de Usuarios</div><p class="alfa-sub">Cuentas, perfiles y estado de acceso del sistema ALFA.</p><div class="alfa-panel">Cargando usuarios…</div>';
    try {
      const usuarios = await pedir('/usuarios');
      host.innerHTML = `<div class="alfa-title">Gestión de Usuarios</div><p class="alfa-sub">Administra cuentas y perfiles de acceso.</p><div class="alfa-actions" style="display:flex;flex-wrap:wrap;align-items:center;gap:10px"><input id="alfaUserSearch" placeholder="Buscar por nombre, documento o correo" aria-label="Buscar usuarios" style="background:#111;border:1px solid #555;color:#eee;padding:9px;border-radius:6px;min-width:250px;flex:1"><select id="alfaUserRoleFilter" aria-label="Filtrar por perfil" style="background:#111;border:1px solid #555;color:#eee;padding:9px;border-radius:6px"><option value="">Todos los perfiles</option><option value="ADMINISTRADOR">Administrador</option><option value="MOTERO">Motero</option><option value="TALLER">Taller</option></select><select id="alfaUserStateFilter" aria-label="Filtrar por estado" style="background:#111;border:1px solid #555;color:#eee;padding:9px;border-radius:6px"><option value="">Todos los estados</option><option value="ACTIVO">Activo</option><option value="INACTIVO">Inactivo</option></select><span class="pill" id="alfaUserCount" aria-live="polite"></span><button class="alfa-btn" id="alfaNewUser">NUEVO USUARIO</button></div><div class="alfa-panel" style="overflow:auto"><table class="alfa-table"><thead><tr><th>Nombre</th><th>Documento</th><th>Correo</th><th>Perfil</th><th>Técnicos</th><th>Estado</th><th>Último ingreso</th><th>Acciones</th></tr></thead><tbody id="alfaUsersRows"></tbody></table></div>`;
      const rows = host.querySelector('#alfaUsersRows');
      const draw = () => {
        const q = host.querySelector('#alfaUserSearch').value.trim().toLowerCase();
        const rol = host.querySelector('#alfaUserRoleFilter').value;
        const estado = host.querySelector('#alfaUserStateFilter').value;
        const filtrados = usuarios.filter(u => `${u.nombre} ${u.documento} ${u.correo}`.toLowerCase().includes(q) && (!rol || u.rol === rol) && (!estado || u.estado === estado));
        rows.innerHTML = filtrados.map(u => `<tr><td>${escapar(u.nombre)}</td><td>${escapar(u.documento)}</td><td>${escapar(u.correo)}</td><td>${escapar(u.rol)}</td><td>${u.rol === 'TALLER' ? `<button class="alfa-btn ghost" data-view-tecnicos="${u.id}" aria-expanded="false">${Number(u.cantidad_tecnicos || 0)} técnicos · Ver equipo</button>` : '—'}</td><td><span class="pill">${escapar(u.estado)}</span></td><td>${escapar(u.ultimo_ingreso || 'Sin ingresos')}</td><td><button class="alfa-btn ghost" data-edit="${u.id}">EDITAR</button> <button class="alfa-btn red" data-delete="${u.id}">ELIMINAR</button></td></tr>`).join('') || '<tr><td colspan="8">No hay usuarios que coincidan con los filtros.</td></tr>';
        const contador = host.querySelector('#alfaUserCount');
        if (contador) contador.textContent = `Mostrando ${filtrados.length} de ${usuarios.length} usuarios`;
      };
      draw();
      host.querySelector('#alfaUserSearch').addEventListener('input', draw);
      host.querySelector('#alfaUserRoleFilter').addEventListener('change', draw);
      host.querySelector('#alfaUserStateFilter').addEventListener('change', draw);
      host.querySelector('#alfaNewUser').addEventListener('click', () => abrirDialogo('Nuevo usuario', camposUsuario(false), { rol: 'MOTERO', estado: 'ACTIVO' }, d => pedir('/usuarios', { method: 'POST', body: JSON.stringify(d) }).then(pintarUsuarios)));
      rows.addEventListener('click', async e => {
        const edit = e.target.closest('[data-edit]'); const del = e.target.closest('[data-delete]');
        const verEquipo = e.target.closest('[data-view-tecnicos]');
        if (verEquipo) {
          const taller = usuarios.find(x => String(x.id) === verEquipo.dataset.viewTecnicos);
          const fila = verEquipo.closest('tr');
          const filaAbierta = fila?.nextElementSibling?.classList.contains('alfa-tech-row') ? fila.nextElementSibling : null;
          if (!taller || !fila) return;
          if (filaAbierta) { filaAbierta.remove(); verEquipo.setAttribute('aria-expanded', 'false'); return; }
          const detalle = document.createElement('tr');
          detalle.className = 'alfa-tech-row';
          detalle.innerHTML = '<td colspan="8"><div class="alfa-panel">Cargando equipo del taller…</div></td>';
          fila.after(detalle);
          verEquipo.disabled = true;
          try {
            const tecnicos = await pedir(`/usuarios/${taller.id}/tecnicos`);
            const lista = tecnicos.map(t => `<div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:8px 0;border-bottom:1px solid #333"><strong>${escapar(t.nombre)}</strong><span>${escapar(t.especialidad)}</span><span class="pill">${escapar(t.estado)}</span></div>`).join('');
            detalle.innerHTML = `<td colspan="8"><div class="alfa-panel"><strong style="color:#ebc165">Equipo de ${escapar(taller.nombre)}</strong>${lista || '<p>No hay técnicos registrados para este local.</p>'}</div></td>`;
            verEquipo.setAttribute('aria-expanded', 'true');
          } catch (err) { detalle.innerHTML = `<td colspan="8"><div class="alfa-panel">${escapar(err.message)}</div></td>`; }
          finally { verEquipo.disabled = false; }
          return;
        }
        if (edit) {
          const u = usuarios.find(x => String(x.id) === edit.dataset.edit); if (!u) return;
          abrirDialogo('Editar usuario', camposUsuario(true), { ...u, clave: '' }, d => pedir(`/usuarios/${u.id}`, { method: 'PUT', body: JSON.stringify(d) }).then(pintarUsuarios));
        }
        if (del) {
          const u = usuarios.find(x => String(x.id) === del.dataset.delete); if (!u || !confirm(`¿Eliminar la cuenta de ${u.nombre}?`)) return;
          try { await pedir(`/usuarios/${u.id}`, { method: 'DELETE' }); await pintarUsuarios(); } catch (err) { alert(err.message); }
        }
      });
    } catch (e) { host.innerHTML = `<div class="alfa-title">Gestión de Usuarios</div><div class="alfa-panel">${escapar(e.message)}</div>`; }
  }

  const tiposMantenimiento = [
    ['CAMBIO_ACEITE', 'Cambio de aceite'], ['PINCHAZO', 'Pinchazo'], ['CAMBIO_PASTILLAS', 'Cambio de pastillas'],
    ['MANTENIMIENTO_GENERAL', 'Mantenimiento general'], ['REPARACION', 'Reparación'], ['OTRO', 'Otro']
  ];

  function pintarDetalleHistorial(host, datos) {
    const alertas = datos.alertas || [];
    const proximo = datos.proximoMantenimiento;
    const aviso = alertas.length
      ? `<div style="padding:12px;border:1px solid ${alertas.some(a => a.nivel === 'VENCIDO') ? '#ef7373' : '#c9a24a'};border-radius:8px;color:${alertas.some(a => a.nivel === 'VENCIDO') ? '#ffaaaa' : '#ebc165'};margin-bottom:12px">${alertas.some(a => a.nivel === 'VENCIDO') ? '⚠' : '🔔'} ${alertas.map(a => escapar(a.mensaje)).join('<br>')}</div>`
      : proximo ? `<div style="padding:12px;border:1px solid #c9a24a;border-radius:8px;color:#ebc165;margin-bottom:12px">Próximo mantenimiento: ${proximo.proximo_mantenimiento_km ? `${Number(proximo.proximo_mantenimiento_km).toLocaleString('es-CO')} km` : 'sin kilometraje programado'}${proximo.proxima_fecha ? ` · ${escapar(proximo.proxima_fecha)}` : ''}</div>` : '';
    const filas = datos.historial.map(h => `<tr><td>${escapar(h.fecha_servicio)}</td><td>${Number(h.kilometraje).toLocaleString('es-CO')} km</td><td>${escapar((tiposMantenimiento.find(x => x[0] === h.tipo) || [h.tipo, h.tipo])[1])}</td><td>${escapar(h.taller || 'No informado')}</td><td>${escapar(h.tecnico || 'No informado')}</td><td>${escapar(h.descripcion)}</td><td>${h.costo == null ? '—' : `$ ${Number(h.costo).toLocaleString('es-CO')}`}</td></tr>`).join('');
    host.innerHTML = `${aviso}<div class="alfa-panel" style="overflow:auto"><table class="alfa-table"><thead><tr><th>Fecha</th><th>Kilometraje</th><th>Servicio</th><th>Taller</th><th>Técnico</th><th>Detalle</th><th>Costo</th></tr></thead><tbody>${filas || '<tr><td colspan="7">Aún no hay servicios registrados para esta moto.</td></tr>'}</tbody></table></div>`;
  }

  async function abrirHistorial(moto, fila, columnas = 7) {
    const siguiente = fila.nextElementSibling?.classList.contains('alfa-history-row') ? fila.nextElementSibling : null;
    if (siguiente) { siguiente.remove(); return; }
    const detalle = document.createElement('tr');
    detalle.className = 'alfa-history-row';
    detalle.innerHTML = `<td colspan="${columnas}"><div class="alfa-panel">Cargando historial de ${escapar(moto.placa)}…</div></td>`;
    fila.after(detalle);
    const host = detalle.querySelector('.alfa-panel');
    try {
      const datos = await pedir(`/motos/${moto.id}/historial`);
      host.innerHTML = `<strong style="display:block;color:#ebc165;margin-bottom:12px">Historial de ${escapar(moto.marca)} ${escapar(moto.modelo)} · ${escapar(moto.placa)}</strong><div data-history-content></div>${sesion()?.role === 'ADMINISTRADOR' ? '<button class="alfa-btn" data-add-service style="margin-top:12px">REGISTRAR SERVICIO</button>' : ''}`;
      pintarDetalleHistorial(host.querySelector('[data-history-content]'), datos);
      host.querySelector('[data-add-service]')?.addEventListener('click', () => registrarServicio(moto, datos.moto.kilometraje, host));
    } catch (e) { host.textContent = e.message; }
  }

  async function registrarServicio(moto, kilometrajeActual, host) {
    try {
      const talleres = (await pedir('/usuarios')).filter(u => u.rol === 'TALLER' && u.estado === 'ACTIVO');
      const equipos = await Promise.all(talleres.map(async taller => ({ taller, tecnicos: await pedir(`/usuarios/${taller.id}/tecnicos`) })));
      const tecnicos = equipos.flatMap(({ taller, tecnicos }) => tecnicos.map(t => ({ ...t, tallerNombre: taller.nombre, tallerId: taller.id })));
      abrirDialogo('Registrar servicio de moto', [
        { key: 'fechaServicio', label: 'Fecha del servicio', type: 'date', required: true },
        { key: 'kilometraje', label: 'Kilometraje al servicio', type: 'number', min: 0, max: kilometrajeActual, required: true },
        { key: 'tipo', label: 'Tipo de servicio', required: true, options: tiposMantenimiento.map(([value, label]) => ({ value, label })) },
        { key: 'descripcion', label: 'Detalle del trabajo realizado', required: true },
        { key: 'tallerUsuarioId', label: 'Local de mantenimiento', options: [{ value: '', label: 'No informado' }, ...talleres.map(t => ({ value: t.id, label: t.nombre }))] },
        { key: 'tecnicoId', label: 'Técnico', options: [{ value: '', label: 'No informado' }, ...tecnicos.map(t => ({ value: t.id, label: `${t.nombre} · ${t.tallerNombre}` }))] },
        { key: 'costo', label: 'Costo (opcional)', type: 'number', min: 0 },
        { key: 'proximoMantenimientoKm', label: 'Próximo mantenimiento (km)', type: 'number', min: kilometrajeActual },
        { key: 'proximaFecha', label: 'Próxima fecha recomendada', type: 'date' }
      ], { fechaServicio: new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' }), kilometraje: kilometrajeActual, tipo: 'CAMBIO_ACEITE' }, async d => {
        if (!d.tallerUsuarioId) d.tallerUsuarioId = null;
        if (!d.tecnicoId) d.tecnicoId = null;
        if (!d.costo) d.costo = null;
        if (!d.proximoMantenimientoKm) d.proximoMantenimientoKm = null;
        if (!d.proximaFecha) d.proximaFecha = null;
        await pedir(`/motos/${moto.id}/historial`, { method: 'POST', body: JSON.stringify(d) });
        const actualizado = await pedir(`/motos/${moto.id}/historial`);
        pintarDetalleHistorial(host.querySelector('[data-history-content]'), actualizado);
      });
    } catch (e) { alert(e.message); }
  }
  const camposMoto = (moto, usuarios) => [
    { key: 'usuarioId', label: 'Propietario', required: true, options: usuarios.map(u => ({ value: u.id, label: `${u.nombre} · ${u.documento}` })) },
    { key: 'placa', label: 'Placa', required: true },
    { key: 'marca', label: 'Marca', required: true },
    { key: 'modelo', label: 'Modelo', required: true },
    { key: 'anio', label: 'Año', type: 'number', min: 1950, required: true },
    { key: 'color', label: 'Color' },
    { key: 'cilindrajeCc', label: 'Cilindraje (cc)', type: 'number', min: 1, required: true },
    { key: 'serialChasis', label: 'Serial de chasis' },
    { key: 'soatHasta', label: 'SOAT hasta', type: 'date' },
    { key: 'tecnomecanicaHasta', label: 'Tecnomecánica hasta', type: 'date' },
    { key: 'kilometraje', label: 'Kilometraje', type: 'number', min: 0, required: true },
    { key: 'estado', label: 'Estado', required: true, options: [{ value: 'ACTIVA', label: 'Activa' }, { value: 'EN_MANTENIMIENTO', label: 'En mantenimiento' }, { value: 'INACTIVA', label: 'Inactiva' }] }
  ];

  async function activarGestionMotos() {
    if (!/gesti[oó]n de motos/i.test(document.title)) return;
    const usuarioActual = sesion();
    const nav = document.querySelector('#main-sidebar nav');
    if (nav) {
      let enlaceMotos = [...nav.querySelectorAll('a')].find(a => /GESTIÓN DE MOTOS/i.test(a.innerText));
      if (enlaceMotos) {
        let enlaceUsuarios = nav.querySelector('[data-alfa-users-link]');
        if (!enlaceUsuarios) {
          enlaceUsuarios = enlaceMotos.cloneNode(true);
          enlaceUsuarios.dataset.alfaUsersLink = 'true';
          enlaceUsuarios.href = '../index.html?modulo=usuarios';
          const partes = enlaceUsuarios.querySelectorAll('span');
          if (partes[0]) partes[0].textContent = 'group';
          if (partes[1]) partes[1].textContent = 'GESTIÓN DE USUARIOS';
          nav.append(enlaceUsuarios);
        }
        [...nav.querySelectorAll('a')].forEach(a => {
          a.style.display = a === enlaceMotos || (a === enlaceUsuarios && usuarioActual?.role === 'ADMINISTRADOR') ? '' : 'none';
        });
      }
    }
    const saludo = [...document.querySelectorAll('#app-header span')].find(s => s.textContent.trim().startsWith('Hola,'));
    if (saludo && usuarioActual) {
      saludo.textContent = `Hola, ${usuarioActual.name}`;
      const rol = saludo.parentElement?.querySelectorAll('span')?.[1];
      if (rol) rol.textContent = `${usuario.role} - ${usuario.name}`;
    }
    const table = document.querySelector('table'); const body = table?.querySelector('tbody');
    if (!table || !body) return;
    const admin = sesion()?.role === 'ADMINISTRADOR';
    const wrapper = table.closest('.bg-surface-container') || table.parentElement;
    const add = document.createElement('button');
    add.type = 'button'; add.className = 'alfa-btn'; add.textContent = 'REGISTRAR MOTO'; add.style.margin = '12px'; add.hidden = !admin;
    wrapper.parentElement.insertBefore(add, wrapper);
    const search = [...document.querySelectorAll('input[type="text"]')].find(x => x.placeholder?.includes('Buscar por placa'));
    const filtrosEstado = [...document.querySelectorAll('[data-moto-filter]')];
    let filtroEstado = 'todos';
    let motos = [];
    let alertasPorMoto = Object.create(null);
    const estadoDeAlerta = moto => {
      const alertas = alertasPorMoto[String(moto.id)] || [];
      return alertas.some(a => a.nivel === 'VENCIDO') ? 'critico' : alertas.length ? 'alerta' : 'aldia';
    };
    const render = () => {
      const q = search?.value.trim().toLowerCase() || '';
      const conteos = { todos: motos.length, aldia: 0, alerta: 0, critico: 0 };
      motos.forEach(moto => { conteos[estadoDeAlerta(moto)] += 1; });
      const etiquetas = { todos: 'Todos', aldia: 'Al Día', alerta: 'Alerta', critico: 'Crítico' };
      filtrosEstado.forEach(button => {
        const clave = button.dataset.motoFilter;
        const activo = clave === filtroEstado;
        button.textContent = `${etiquetas[clave]} (${conteos[clave]})`;
        button.setAttribute('aria-pressed', String(activo));
        button.classList.toggle('bg-primary', activo);
        button.classList.toggle('text-on-primary', activo);
        button.classList.toggle('font-bold', activo);
        button.classList.toggle('shadow-sm', activo);
        button.classList.toggle('bg-surface-container-high', !activo);
        button.classList.toggle('text-on-surface-variant', !activo);
      });
      const list = motos.filter(m => {
        const coincideTexto = `${m.placa} ${m.marca} ${m.modelo} ${m.propietario} ${m.serial_chasis}`.toLowerCase().includes(q);
        return coincideTexto && (filtroEstado === 'todos' || estadoDeAlerta(m) === filtroEstado);
      });
      body.innerHTML = list.map(m => `<tr class="hover:bg-surface-container-high/60"><td>${escapar(m.placa)}</td><td>${escapar(`${m.marca} ${m.modelo}`)}<br><small>${escapar(m.color || '')} · ${escapar(m.anio)}</small></td><td>${escapar(m.cilindraje_cc)} cc</td><td>${escapar(m.soat_hasta || 'Sin dato')}</td><td>${escapar(m.tecnomecanica_hasta || 'Sin dato')}</td><td>${Number(m.kilometraje).toLocaleString('es-CO')} km</td><td style="text-align:right"><span>${escapar(m.propietario)}</span> <button class="alfa-btn ghost" data-history-moto="${m.id}">${alertasPorMoto[String(m.id)]?.some(a => a.nivel === 'VENCIDO') ? '⚠ ALERTA · HISTORIAL' : alertasPorMoto[String(m.id)]?.length ? '🔔 PRÓXIMO · HISTORIAL' : 'HISTORIAL'}</button>${admin ? ` <button class="alfa-btn ghost" data-edit-moto="${m.id}">EDITAR</button> <button class="alfa-btn red" data-delete-moto="${m.id}">ELIMINAR</button>` : ''}</td></tr>`).join('') || `<tr><td colspan="7" style="padding:20px;text-align:center">${motos.length ? 'No hay motos que coincidan con el filtro.' : 'No hay motos registradas.'}</td></tr>`;
    };
    async function recargar() {
      try {
        motos = await pedir('/motos');
        const resultadosHistorial = await Promise.all(motos.map(async moto => {
          try { const historial = await pedir(`/motos/${moto.id}/historial`); return [String(moto.id), historial.alertas || []]; }
          catch { return [String(moto.id), []]; }
        }));
        alertasPorMoto = Object.fromEntries(resultadosHistorial);
        const selector = document.getElementById('btn-vehicle-selector');
        if (selector) {
          const activa = motos[0];
          selector.innerHTML = activa
            ? `<span class="material-symbols-outlined">two_wheeler</span><span>VEHÍCULO ACTIVO: [ ${escapar(activa.placa)} ] (${escapar(activa.marca)} ${escapar(activa.modelo)})</span><span class="material-symbols-outlined">expand_more</span>`
            : '<span class="material-symbols-outlined">two_wheeler</span><span>SIN MOTOCICLETA REGISTRADA</span>';
        }
        render();
      } catch (e) { body.innerHTML = `<tr><td colspan="7">${escapar(e.message)}</td></tr>`; }
    }
    if (search) search.addEventListener('input', render);
    filtrosEstado.forEach(button => button.addEventListener('click', () => { filtroEstado = button.dataset.motoFilter; render(); }));
    add.addEventListener('click', async () => {
      try {
        const usuarios = await pedir('/usuarios');
        abrirDialogo('Registrar motocicleta', camposMoto(null, usuarios.filter(u => u.estado === 'ACTIVO')), { anio: new Date().getFullYear(), kilometraje: 0, estado: 'ACTIVA' }, d => pedir('/motos', { method: 'POST', body: JSON.stringify(d) }).then(recargar));
      } catch (e) { alert(e.message); }
    });
    table.addEventListener('click', async e => {
      const edit = e.target.closest('[data-edit-moto]'); const del = e.target.closest('[data-delete-moto]'); const history = e.target.closest('[data-history-moto]');
      if (history) { const moto = motos.find(x => String(x.id) === history.dataset.historyMoto); if (moto) await abrirHistorial(moto, history.closest('tr')); return; }
      if (edit) {
        const m = motos.find(x => String(x.id) === edit.dataset.editMoto); if (!m) return;
        try {
          const usuarios = await pedir('/usuarios');
          abrirDialogo('Editar motocicleta', camposMoto(m, usuarios.filter(u => u.estado === 'ACTIVO')), { ...m, usuarioId: m.usuario_id, cilindrajeCc: m.cilindraje_cc, serialChasis: m.serial_chasis, soatHasta: m.soat_hasta, tecnomecanicaHasta: m.tecnomecanica_hasta }, d => pedir(`/motos/${m.id}`, { method: 'PUT', body: JSON.stringify(d) }).then(recargar));
        } catch (err) { alert(err.message); }
      }
      if (del) {
        const m = motos.find(x => String(x.id) === del.dataset.deleteMoto); if (!m || !confirm(`¿Eliminar la moto ${m.placa}?`)) return;
        try { await pedir(`/motos/${m.id}`, { method: 'DELETE' }); await recargar(); } catch (err) { alert(err.message); }
      }
    });
    await recargar();
  }

  document.addEventListener('DOMContentLoaded', () => {
    activarNavegacionUsuarios();
    if (sesion() && !token()) {
      localStorage.removeItem('alfaSession');
      window.location.reload();
      return;
    }
    if (sesion() && token()) mostrarTablero();
    window.logoutAlfa = function () {
      localStorage.removeItem('alfaToken');
      localStorage.removeItem('alfaSession');
      window.location.reload();
    };
    if (/gesti[oó]n de motos/i.test(document.title) && !token()) {
      window.location.replace('../index.html?login=1');
      return;
    }
    activarGestionMotos();
  });
})();
document.addEventListener('DOMContentLoaded', () => {
  const m = document.getElementById('registerModal');
  if (!m) return;
  m.style.overflowY = 'auto';
  m.innerHTML = `<div class="alfa-card" style="max-height:85vh;overflow-y:auto;margin:auto"><button class="alfa-close" onclick="closeAlfaModal('registerModal')" type="button">✕</button><div class="alfa-title" style="font-size:28px">Registro en ALFA</div><p class="alfa-sub">Elige tu placa de perfil para registrar una cuenta de Motero o un Taller.</p><form class="alfa-form" id="registerForm"><div class="full"><label style="display:block;margin-bottom:8px">Tipo de cuenta</label><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px"><button type="button" id="regPlateMotero" data-reg-role="MOTERO" class="demo-metal-plate p-3 rounded-lg brushed-metal flex items-center justify-between"><span class="font-bold uppercase">MOTERO</span><span>›</span></button><button type="button" id="regPlateTaller" data-reg-role="TALLER" class="demo-metal-plate p-3 rounded-lg brushed-metal flex items-center justify-between"><span class="font-bold uppercase">TALLER</span><span>›</span></button></div><select id="alfaRegisterAccountType" name="accountType" style="display:none"><option value="MOTERO" selected>MOTERO</option><option value="TALLER">TALLER</option></select></div><div><label>Nombre completo</label><input name="name" required/></div><div><label>Correo</label><input name="email" required type="email"/></div><div><label>Teléfono</label><input name="phone" required/></div><div><label>Documento</label><input name="doc" required/></div><div><label>Ciudad</label><select name="city"><option>Bogotá</option><option>Soacha</option><option>Medellín</option><option>Cali</option><option>Otra</option></select></div><div><label>Contraseña (mín. 10 caracteres)</label><input minlength="10" name="pass" required type="password"/></div><div><label>Confirmar contraseña</label><input minlength="10" name="pass2" required type="password"/></div><div id="alfaTallerFields" class="full" style="display:none;grid-template-columns:1fr 1fr;gap:14px;padding:12px;border:1px solid rgba(56,189,248,.45);border-radius:8px;background:#0b1116"><div class="full" style="color:#38bdf8;font-size:11px">Datos del Taller o Centro de Tecnomecánica</div><div><label>Nombre del taller o centro</label><input name="workshopName"/></div><div><label>Tipo de taller</label><select name="workshopType"><option value="MANTENIMIENTO">Taller de mantenimiento de motos</option><option value="TECNOMECANICA">Centro de tecnomecánica</option><option value="MIXTO">Mantenimiento y tecnomecánica</option></select></div><div><label>Dirección del local</label><input name="workshopAddress"/></div><div><label>Teléfono del local</label><input name="workshopPhone"/></div></div><div class="full"><label><input required style="width:auto;margin-right:8px" type="checkbox"/>Acepto los términos y condiciones de ALFA.</label></div><div class="full" style="display:flex;justify-content:center;margin-top:8px"><button class="alfa-btn" id="alfaRegisterSubmitBtn" type="submit" style="min-width:260px;text-align:center">CREAR CUENTA MOTERO</button></div></form></div>`;
  if (typeof sincronizarTipoRegistro === 'function') sincronizarTipoRegistro();
});document.addEventListener('DOMContentLoaded', () => {
  const modal = document.getElementById('registerModal');
  if (!modal) return;

  modal.style.overflowY = 'auto';
  modal.innerHTML = `
    <div class="alfa-card" style="max-width:720px;width:100%;max-height:86vh;overflow-y:auto;margin:auto;position:relative;padding-bottom:24px;">
      <button class="alfa-close" onclick="closeAlfaModal('registerModal')" type="button">✕</button>
      <div class="alfa-title" style="font-size:28px">Registro en ALFA</div>
      <p class="alfa-sub">Elige tu placa de perfil para registrar una cuenta de Motero o un Taller.</p>

      <form class="alfa-form" id="registerForm">
        <div class="full">
          <label style="display:block;margin-bottom:8px">Tipo de cuenta</label>
          <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px">
            <button type="button" id="regPlateMotero" data-reg-role="MOTERO"
              class="demo-metal-plate group relative p-3 rounded-lg brushed-metal border border-outline/50 hover:border-secondary transition-all duration-200 cursor-pointer shadow active:scale-[0.98] flex items-center justify-between text-left"
              style="--profile-color:#e11d48;--profile-glow:rgba(225,29,72,0.7)">
              <span class="font-label-sm text-[11px] text-secondary uppercase font-bold tracking-wider">MOTERO</span>
              <span class="material-symbols-outlined text-secondary text-[18px]">chevron_right</span>
            </button>

            <button type="button" id="regPlateTaller" data-reg-role="TALLER"
              class="demo-metal-plate group relative p-3 rounded-lg brushed-metal border border-outline/50 hover:border-tertiary transition-all duration-200 cursor-pointer shadow active:scale-[0.98] flex items-center justify-between text-left"
              style="--profile-color:#38bdf8;--profile-glow:rgba(56,189,248,0.7)">
              <span class="font-label-sm text-[11px] text-tertiary uppercase font-bold tracking-wider">TALLER</span>
              <span class="material-symbols-outlined text-tertiary text-[18px]">chevron_right</span>
            </button>
          </div>
          <select id="alfaRegisterAccountType" name="accountType" style="display:none">
            <option value="MOTERO" selected>MOTERO</option>
            <option value="TALLER">TALLER</option>
          </select>
        </div>

        <div><label>Nombre completo</label><input name="name" placeholder="Nombre del responsable o motero" required/></div>
        <div><label>Correo</label><input name="email" placeholder="correo@ejemplo.com" required type="email"/></div>
        <div><label>Teléfono</label><input name="phone" placeholder="300 000 0000" required/></div>
        <div><label>Documento</label><input name="doc" placeholder="C.C." required/></div>
        <div><label>Ciudad</label><select name="city"><option>Bogotá</option><option>Soacha</option><option>Medellín</option><option>Cali</option><option>Otra</option></select></div>
        <div><label>Contraseña (mín. 5 caracteres)</label><input minlength="5" name="pass" required type="password"/></div>
        <div><label>Confirmar contraseña</label><input minlength="5" name="pass2" required type="password"/></div>

        <div id="alfaTallerFields" class="full" style="display:none;grid-template-columns:1fr 1fr;gap:14px;padding:12px;border:1px solid rgba(56,189,248,.45);border-radius:8px;background:#0b1116">
          <div class="full" style="color:#38bdf8;font-size:11px;font-family:'Space Mono',monospace;text-transform:uppercase">Datos del Taller o Centro de Tecnomecánica</div>
          <div><label>Nombre del taller o centro</label><input name="workshopName" placeholder="Ej. Taller / CDA El Motor"/></div>
          <div><label>Tipo de taller</label><select name="workshopType"><option value="MANTENIMIENTO">Taller de mantenimiento de motos</option><option value="TECNOMECANICA">Centro de tecnomecánica</option><option value="MIXTO">Mantenimiento y tecnomecánica</option></select></div>
          <div><label>Dirección del local</label><input name="workshopAddress" placeholder="Dirección exacta"/></div>
          <div><label>Teléfono del local</label><input name="workshopPhone" placeholder="Teléfono fijo o WhatsApp del local"/></div>
        </div>

        <div class="full"><label><input required style="width:auto;margin-right:8px" type="checkbox"/>Acepto los términos y condiciones de ALFA.</label></div>

        <div class="full" style="display:flex;justify-content:center;margin-top:8px">
          <button class="alfa-btn" id="alfaRegisterSubmitBtn" type="submit" style="min-width:260px;text-align:center">CREAR CUENTA MOTERO</button>
        </div>
      </form>
    </div>
  `;

  const syncRole = (rol) => {
    const sel = document.getElementById('alfaRegisterAccountType');
    const tallerBox = document.getElementById('alfaTallerFields');
    const inputTaller = document.querySelector('#registerForm input[name="workshopName"]');
    const btn = document.getElementById('alfaRegisterSubmitBtn');
    const pMotero = document.getElementById('regPlateMotero');
    const pTaller = document.getElementById('regPlateTaller');
    if (!sel) return;

    if (rol === 'MOTERO' || rol === 'TALLER') sel.value = rol;
    const esTaller = sel.value === 'TALLER';

    if (pMotero) {
      pMotero.classList.toggle('profile-selected', !esTaller);
      pMotero.style.borderColor = !esTaller ? '#e11d48' : '';
      pMotero.style.boxShadow = !esTaller ? '0 0 18px rgba(225, 29, 72, 0.55)' : '';
    }
    if (pTaller) {
      pTaller.classList.toggle('profile-selected', esTaller);
      pTaller.style.borderColor = esTaller ? '#38bdf8' : '';
      pTaller.style.boxShadow = esTaller ? '0 0 18px rgba(56, 189, 248, 0.55)' : '';
    }

    if (tallerBox) tallerBox.style.display = esTaller ? 'grid' : 'none';
    if (inputTaller) inputTaller.required = esTaller;

    if (btn) {
      btn.textContent = esTaller ? 'CREAR CUENTA TALLER' : 'CREAR CUENTA MOTERO';
      if (esTaller) {
        btn.style.borderColor = '#38bdf8';
        btn.style.background = 'linear-gradient(90deg, #0284c7, #38bdf8, #0284c7)';
        btn.style.color = '#06131a';
        btn.style.boxShadow = '0 0 22px rgba(56, 189, 248, 0.72)';
      } else {
        btn.style.borderColor = '#ff557a';
        btn.style.background = 'linear-gradient(90deg, #be123c, #e11d48, #be123c)';
        btn.style.color = '#fff1f2';
        btn.style.boxShadow = '0 0 22px rgba(225, 29, 72, 0.72)';
      }
    }
  };

  modal.addEventListener('click', (e) => {
    const placa = e.target.closest('[data-reg-role]');
    if (!placa) return;
    e.preventDefault();
    syncRole(placa.dataset.regRole);
  });

  syncRole('MOTERO');
});
