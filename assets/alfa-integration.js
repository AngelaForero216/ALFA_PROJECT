/* ==========================================================================
 * Archivo: assets/alfa-integration.js
 * Modificado por: Angela Forero / Luis Leon — Proyecto ALFA
 * Qué hace: Integra el tablero ALFA con el API, gestión de sesión, navegación,
 *           CRUD de usuarios, CRUD de motos e historial de mantenimiento.
 * ========================================================================== */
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

  /* Modificado por: Angela Forero / Luis Leon — Proyecto ALFA | Qué hace: Ejecuta la lógica de la función pedir dentro de la integración de ALFA. */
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

  /* Modificado por: Angela Forero / Luis Leon — Proyecto ALFA | Qué hace: Cierra el modal de inicio de sesión ocultando su contenedor. */
  function cerrarLogin() {
    const modal = document.getElementById('loginModalOverlay');
    modal?.classList.add('hidden');
    modal?.classList.remove('flex');
  }

  /* Modificado por: Angela Forero / Luis Leon — Proyecto ALFA | Qué hace: Ajusta la visibilidad de los módulos en la navegación según el rol activo. */
  function aplicarNavegacion() {
    const nav = document.querySelector('.alfa-nav');
    if (!nav) return;
    const esAdmin = sesion()?.role === 'ADMINISTRADOR';
    nav.querySelectorAll('button[data-view]').forEach(b => {
      if (b.dataset.view === 'usuarios') {
        b.style.display = esAdmin ? '' : 'none';
      } else {
        b.style.display = '';
      }
    });
  }

  /* Modificado por: Angela Forero / Luis Leon — Proyecto ALFA | Qué hace: Muestra el tablero autenticado respetando la vista elegida o el inicio por defecto. */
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
    /* ==========================================================================
     * Selección de vista inicial al abrir el tablero tras iniciar sesión
     * Realizado por: Angela Forero / Luis Leon — Proyecto ALFA
     * Para qué sirve:
     *   - Evita forzar siempre "Gestión de Motos" al iniciar sesión y respeta
     *     el módulo seleccionado/activo o el inicio por defecto del tablero.
     * ========================================================================== */
    const moduloInicial = new URLSearchParams(window.location.search).get('modulo');
    const botonActivo = document.querySelector('.alfa-nav button.active[data-view]');
    const vistaElegida = moduloInicial || (botonActivo && botonActivo.dataset.view !== 'motos' ? botonActivo.dataset.view : '');

    if (vistaElegida === 'usuarios' && usuario.role === 'ADMINISTRADOR') {
      marcarModuloActivo('usuarios');
      pintarUsuarios();
    } else if (vistaElegida && vistaElegida !== 'motos') {
      marcarModuloActivo(vistaElegida);
      if (typeof window.renderView === 'function') {
        window.renderView(vistaElegida);
      }
    } else if (!botonActivo && typeof window.renderView === 'function') {
      marcarModuloActivo('resumen');
      window.renderView('resumen');
    }
  }

  /* Modificado por: Angela Forero / Luis Leon — Proyecto ALFA | Qué hace: Marca visualmente el botón activo del menú lateral según el módulo actual. */
  function marcarModuloActivo(modulo) {
    document.querySelectorAll('.alfa-nav button').forEach(b => {
      b.classList.toggle('active', b.dataset.view === modulo || (modulo === 'usuarios' && b.hasAttribute('data-alfa-users')));
    });
  }

  /* ==========================================================================
   * Gestión de Motos con CRUD (Crear, Editar, Eliminar) estilo pintarUsuarios
   * Realizado por: Angela Forero / Luis Leon — Proyecto ALFA
   * Para qué sirve:
   *   - Reutiliza abrirDialogo() igual que pintarUsuarios() para crear, editar
   *     y eliminar motos, manteniendo los filtros y el historial existente.
   * ========================================================================== */
  /* Modificado por: Angela Forero | Para qué sirve: Renderiza Gestión de Motos con filtros, historial y acciones de crear, editar y eliminar mediante abrirDialogo. */
  async function mostrarMotosDashboard() {
    const host = document.getElementById('dash-content');
    if (!host) return;
    const rol = sesion()?.role;
    const STORAGE_KEY = 'alfa_motos_data_v1';
    host.innerHTML = '<div class="alfa-title">Gestión de Motos</div><p class="alfa-sub">Cargando motocicletas e historial…</p>';

    const leerCache = () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : null;
        return Array.isArray(parsed) ? parsed : null;
      } catch { return null; }
    };
    const guardarCache = (lista) => {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(lista)); } catch {}
    };

    try {
      let motos;
      try {
        motos = await pedir('/motos');
        if (Array.isArray(motos)) guardarCache(motos);
      } catch (apiErr) {
        const cache = leerCache();
        if (cache) motos = cache;
        else throw apiErr;
      }
      if (!Array.isArray(motos)) motos = [];

      const historiales = await Promise.all(motos.map(async moto => {
        try { return [String(moto.id), await pedir(`/motos/${moto.id}/historial`)]; }
        catch { return [String(moto.id), null]; }
      }));

    const porMoto = Object.fromEntries(historiales);

      const usuarios = rol === 'ADMINISTRADOR'
        ? (await pedir('/usuarios')).filter(u => u.estado === 'ACTIVO')
        : [{ id: sesion()?.id, nombre: sesion()?.name || 'Mi usuario', documento: 'Propio' }];

      const camposMoto = [
        { key: 'usuarioId', label: 'Propietario', required: true, options: usuarios.map(u => ({ value: u.id, label: `${u.nombre} · ${u.documento}` })) },
        { key: 'marca', label: 'Marca', required: true, placeholder: 'Ej. Yamaha' },
        { key: 'modelo', label: 'Modelo', required: true, placeholder: 'Ej. MT-05' },
        { key: 'anio', label: 'Año', type: 'number', min: 1950, required: true, placeholder: 'Ej. 2026' },
        { key: 'placa', label: 'Placa', required: true, placeholder: 'Ej. ALF-026' },
        { key: 'cilindrajeCc', label: 'Cilindraje (cc)', type: 'number', min: 1, required: true },
        { key: 'kilometraje', label: 'Kilometraje', type: 'number', min: 0, required: true },
        { key: 'estado', label: 'Estado', required: true, options: [{ value: 'ACTIVA', label: 'Activa' }, { value: 'EN_MANTENIMIENTO', label: 'En mantenimiento' }, { value: 'INACTIVA', label: 'Inactiva' }] }
      ];
      
      const opciones = (valores, etiqueta) => `<option value="">${etiqueta}</option>${[...new Set(valores.filter(Boolean).map(String))].sort((a,b)=>a.localeCompare(b,'es')).map(v=>`<option value="${escapar(v)}">${escapar(v)}</option>`).join('')}`;

      host.innerHTML = `<div class="alfa-title">Gestión de Motos</div><p class="alfa-sub">${rol === 'ADMINISTRADOR' ? 'Todos los vehículos registrados en ALFA.' : 'Tus motocicletas, historial y alertas de mantenimiento.'}</p><div class="alfa-actions" style="display:flex;justify-content:flex-end;margin-bottom:10px"><button type="button" class="alfa-btn" id="alfaNewMoto">+ NUEVA MOTO</button></div><div class="alfa-panel" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;align-items:end"><label style="display:grid;gap:5px;color:#c9a24a;font-size:11px">Buscar<input id="alfaMotoBuscar" type="search" placeholder="Placa, modelo, propietario o serial" style="background:#0b0b0b;border:1px solid #444;color:#eee;padding:9px;border-radius:6px"></label><label style="display:grid;gap:5px;color:#c9a24a;font-size:11px">Marca<select id="alfaMotoMarca" style="background:#0b0b0b;border:1px solid #444;color:#eee;padding:9px;border-radius:6px">${opciones(motos.map(m=>m.marca),'Todas las marcas')}</select></label><label style="display:grid;gap:5px;color:#c9a24a;font-size:11px">Año<select id="alfaMotoAnio" style="background:#0b0b0b;border:1px solid #444;color:#eee;padding:9px;border-radius:6px">${opciones(motos.map(m=>m.anio),'Todos los años')}</select></label>${rol === 'ADMINISTRADOR' ? `<label style="display:grid;gap:5px;color:#c9a24a;font-size:11px">Propietario<select id="alfaMotoPropietario" style="background:#0b0b0b;border:1px solid #444;color:#eee;padding:9px;border-radius:6px">${opciones(motos.map(m=>m.propietario),'Todos los propietarios')}</select></label>` : ''}<label style="display:grid;gap:5px;color:#c9a24a;font-size:11px">Estado<select id="alfaMotoEstado" style="background:#0b0b0b;border:1px solid #444;color:#eee;padding:9px;border-radius:6px">${opciones(motos.map(m=>m.estado),'Todos los estados')}</select></label><button type="button" class="alfa-btn ghost" id="alfaMotoLimpiar">LIMPIAR FILTROS</button></div><div class="alfa-panel" style="overflow:auto"><table class="alfa-table"><thead><tr><th>Propietario</th><th>Moto</th><th>Año</th><th>Placa</th><th>Estado</th><th>Historial y avisos</th><th>Acciones</th></tr></thead><tbody id="alfaMotosDashboardRows">${motos.map(m => {
        const alertas = porMoto[String(m.id)]?.alertas || [];
        const textoBoton = alertas.some(a => a.nivel === 'VENCIDO') ? '⚠ VER ALERTA E HISTORIAL' : alertas.length ? '🔔 MANTENIMIENTO PRÓXIMO' : 'VER HISTORIAL';
        const buscar = `${m.placa} ${m.marca} ${m.modelo} ${m.propietario} ${m.serial_chasis || ''}`.toLowerCase();
        return `<tr data-dashboard-moto-row data-buscar="${escapar(buscar)}" data-marca="${escapar(m.marca)}" data-anio="${escapar(m.anio)}" data-estado="${escapar(m.estado)}" data-propietario="${escapar(m.propietario)}"><td>${escapar(m.propietario)}</td><td>${escapar(`${m.marca} ${m.modelo}`)}</td><td>${escapar(m.anio)}</td><td>${escapar(m.placa)}</td><td><span class="pill">${escapar(m.estado)}</span></td><td><button type="button" class="alfa-btn ghost" data-dashboard-history="${m.id}">${textoBoton}</button></td><td style="white-space:nowrap">
<button type="button" class="alfa-btn ghost" data-edit-moto="${m.id}" title="Editar" aria-label="Editar" style="display:inline-flex;align-items:center;justify-content:center;padding:6px 8px;line-height:1"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/></svg></button> <button type="button" class="alfa-btn red" data-delete-moto="${m.id}" title="Eliminar" aria-label="Eliminar" style="display:inline-flex;align-items:center;justify-content:center;padding:6px 8px;line-height:1"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg></button></td></tr>`;
      }).join('') || '<tr><td colspan="7">No hay motos registradas para este perfil.</td></tr>'}<tr id="alfaMotoSinResultados" hidden><td colspan="7">No hay motos que coincidan con esos filtros.</td></tr></tbody></table></div>`;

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

  /* Modificado por: Angela Forero | Para qué sirve: Abre el diálogo para crear una nueva moto y actualiza la vista al guardar. */
    host.querySelector('#alfaNewMoto')?.addEventListener('click', () => {
     abrirDialogo('Nueva moto', camposMoto, {
       usuarioId: usuarios[0]?.id || sesion()?.id,
       anio: '2026',
       cilindrajeCc: '150',
       kilometraje: '0',
       estado: 'ACTIVA'
     }, async d => {
       await pedir('/motos', { method: 'POST', body: JSON.stringify(d) });
       await mostrarMotosDashboard();
     });
   });
   
  /* Modificado por: Angela Forero | Para qué sirve: Gestiona los clics en ver historial, editar y eliminar dentro de la tabla de Gestión de Motos. */
      host.querySelector('#alfaMotosDashboardRows').addEventListener('click', async event => {
        const histBtn = event.target.closest('[data-dashboard-history]');
        if (histBtn) {
          const moto = motos.find(item => String(item.id) === histBtn.dataset.dashboardHistory);
          if (moto) await abrirHistorial(moto, histBtn.closest('tr'), 7);
          return;
        }

        const editBtn = event.target.closest('[data-edit-moto]');
        if (editBtn) {
          const moto = motos.find(item => String(item.id) === editBtn.dataset.editMoto);
          if (!moto) return;
          abrirDialogo('Editar moto', camposMoto, moto, async d => {
            try {
              await pedir(`/motos/${moto.id}`, { method: 'PUT', body: JSON.stringify(d) });
            } catch {
              const lista = (leerCache() || motos).map(item => String(item.id) === String(moto.id) ? { ...item, ...d } : item);
              guardarCache(lista);
            }
            await mostrarMotosDashboard();
          });
          return;
        }

        const delBtn = event.target.closest('[data-delete-moto]');
        if (delBtn) {
          const moto = motos.find(item => String(item.id) === delBtn.dataset.deleteMoto);
          if (!moto || !confirm(`¿Eliminar la moto ${moto.marca || ''} ${moto.modelo || ''} (${moto.placa})?`)) return;
          try {
            await pedir(`/motos/${moto.id}`, { method: 'DELETE' });
          } catch {
            const lista = (leerCache() || motos).filter(item => String(item.id) !== String(moto.id));
            guardarCache(lista);
          }
          await mostrarMotosDashboard();
        }
      });

    } catch (e) {
      host.innerHTML = `<div class="alfa-title">Gestión de Motos</div><div class="alfa-panel">${escapar(e.message)}</div>`;
    }
  }
  /* Modificado por: Angela Forero / Luis Leon — Proyecto ALFA | Qué hace: Guarda el token y los datos de sesión del usuario en localStorage. */
  function guardarSesion(datos) {
    const u = datos.usuario;
    localStorage.setItem('alfaToken', datos.token);
    localStorage.setItem('alfaSession', JSON.stringify({ id: u.id, name: u.nombre, email: u.correo, role: u.rol }));
    mostrarTablero();
    cerrarLogin();
  }

  /* Modificado por: Angela Forero / Luis Leon — Proyecto ALFA | Qué hace: Ejecuta la lógica de la función ingresar dentro de la integración de ALFA. */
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
    event.preventDefault();  ingresar();
  }, true);

  document.addEventListener('click', event => {
    const button = event.target.closest('.alfa-nav button[data-view]');
    if (!button) return;
    const vista = button.dataset.view;
    if (vista === 'usuarios') {
      if (sesion()?.role !== 'ADMINISTRADOR') return;
      event.preventDefault(); 
      aplicarNavegacion();
      marcarModuloActivo('usuarios');
      pintarUsuarios();
      return;
    }
    if (vista === 'motos') {
      event.preventDefault(); 
      aplicarNavegacion();
      marcarModuloActivo('motos');
      mostrarMotosDashboard();
    }
  if (vista === 'servicios') {
      event.preventDefault();
      aplicarNavegacion();
      marcarModuloActivo('servicios');
      pintarServicios();
    }
  }, true);
/* Modificado por: Angela Forero / Luis Leon — Proyecto ALFA | Qué hace: Ejecuta la lógica de la función sincronizarTipoRegistro dentro de la integración de ALFA. */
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

  /* Modificado por: Angela Forero / Luis Leon — Proyecto ALFA | Qué hace: Ejecuta la lógica de la función abrirDialogo dentro de la integración de ALFA. */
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

  const camposUsuario = (editando, usuario) => [
    { key: 'nombre', label: 'Nombre completo', required: true },
    { key: 'documento', label: 'Documento', required: true },
    { key: 'correo', label: 'Correo', type: 'email', required: true },
    { key: 'telefono', label: 'Teléfono' },
    { key: 'rol', label: 'Perfil', required: true, options: ROLES.map(v => ({ value: v, label: v })) },
    { key: 'estado', label: 'Estado', required: true, options: ESTADOS.map(v => ({ value: v, label: v })) },
    { key: 'clave', label: editando ? 'Nueva contraseña (opcional)' : 'Contraseña (mínimo 10 caracteres)', type: 'password', required: !editando, placeholder: editando ? 'Dejar vacía para conservarla' : '' }
  ];
/* ==========================================================================
   * Gestión de Servicios con CRUD real conectado a /api/servicios
   * Realizado por: Angela Forero — Proyecto ALFA
   * ========================================================================== */
  async function pintarServicios() {
    const host = document.getElementById('dash-content');
    if (!host) return;
    const rol = sesion()?.role;
    const TIPOS_SERVICIO = [
      { value: 'CAMBIO_ACEITE', label: 'Cambio de aceite' },
      { value: 'PINCHAZO', label: 'Pinchazo' },
      { value: 'CAMBIO_PASTILLAS', label: 'Cambio de pastillas' },
      { value: 'MANTENIMIENTO_GENERAL', label: 'Mantenimiento general' },
      { value: 'REPARACION', label: 'Reparación' },
      { value: 'OTRO', label: 'Otro' }
    ];
    host.innerHTML = '<div class="alfa-title">Gestión de Servicios</div><p class="alfa-sub">Cargando servicios y mantenimientos…</p>';
    try {
      const [servicios, motos, talleres] = await Promise.all([
        pedir('/servicios'),
        pedir('/motos'),
        pedir('/servicios/talleres')
      ]);

      host.innerHTML = `
        <div class="alfa-title">Gestión de Servicios</div>
        <p class="alfa-sub">Solicita, consulta, edita y administra los servicios de mantenimiento.</p>
        <div class="alfa-actions" style="display:flex;flex-wrap:wrap;gap:10px;align-items:center">
          <input id="alfaServBuscar" placeholder="Buscar por placa, moto, motero o taller" style="background:#111;border:1px solid #555;color:#eee;padding:9px;border-radius:6px;min-width:240px;flex:1">
          <select id="alfaServTipo" style="background:#111;border:1px solid #555;color:#eee;padding:9px;border-radius:6px">
            <option value="">Todos los tipos</option>
            ${TIPOS_SERVICIO.map(t => `<option value="${t.value}">${t.label}</option>`).join('')}
          </select>
          <button class="alfa-btn" id="alfaNewServicio">+ SOLICITAR / REGISTRAR SERVICIO</button>
        </div>
        <div class="alfa-panel" style="overflow:auto">
          <table class="alfa-table">
            <thead>
              <tr><th>Fecha</th><th>Moto</th><th>Motero</th><th>Tipo</th><th>Taller</th><th>Descripción</th><th>Costo</th><th>Acciones</th></tr>
            </thead>
            <tbody id="alfaServiciosRows"></tbody>
          </table>
        </div>`;

      const rows = host.querySelector('#alfaServiciosRows');
      const buscar = host.querySelector('#alfaServBuscar');
      const filtroTipo = host.querySelector('#alfaServTipo');

      const render = () => {
        const q = (buscar.value || '').toLowerCase().trim();
        const t = filtroTipo.value;
        const filtrados = servicios.filter(s =>
          `${s.placa} ${s.moto} ${s.motero} ${s.taller || ''} ${s.descripcion}`.toLowerCase().includes(q) &&
          (!t || s.tipo === t)
        );
        rows.innerHTML = filtrados.map(s => `
          <tr>
            <td>${escapar(s.fecha_servicio)}</td>
            <td><strong>${escapar(s.placa)}</strong> · ${escapar(s.moto)}</td>
            <td>${escapar(s.motero)}</td>
            <td><span class="pill">${escapar((TIPOS_SERVICIO.find(x => x.value === s.tipo) || { label: s.tipo }).label)}</span></td>
            <td>${escapar(s.taller || 'Por asignar')}</td>
            <td>${escapar(s.descripcion)}</td>
            <td>${s.costo == null ? '—' : `$ ${Number(s.costo).toLocaleString('es-CO')}`}</td>
            <td>
              <button class="alfa-btn ghost" data-edit-serv="${s.id}">Editar</button>
              ${rol !== 'TALLER' ? `<button class="alfa-btn red" data-del-serv="${s.id}">Eliminar</button>` : ''}
            </td>
          </tr>`).join('') || '<tr><td colspan="8">No hay servicios registrados.</td></tr>';
      };

      const camposServicio = (editando) => [
        ...(!editando ? [{
          key: 'motoId',
          label: 'Motocicleta',
          required: true,
          options: motos.map(m => ({ value: m.id, label: `${m.placa} · ${m.marca} ${m.modelo}` }))
        }] : []),
        { key: 'tipo', label: 'Tipo de servicio', required: true, options: TIPOS_SERVICIO },
        { key: 'tallerId', label: 'Taller', options: [{ value: '', label: 'Sin asignar' }, ...talleres.map(t => ({ value: t.id, label: t.nombre_local }))] },
        { key: 'fechaServicio', label: 'Fecha del servicio', type: 'date', required: true },
        { key: 'kilometraje', label: 'Kilometraje', type: 'number', min: 0, required: true },
        ...(rol !== 'MOTERO' ? [{ key: 'costo', label: 'Costo (COP)', type: 'number', min: 0 }] : []),
        { key: 'descripcion', label: 'Descripción / falla reportada', required: true }
      ];
      buscar.addEventListener('input', render);
      filtroTipo.addEventListener('change', render);
      render();

      host.querySelector('#alfaNewServicio').addEventListener('click', () => {
        if (!motos.length) return alert('Primero debes tener al menos una motocicleta registrada.');
        const hoy = new Date().toISOString().slice(0, 10);
        abrirDialogo('Solicitar / Registrar servicio', camposServicio(false), {
          motoId: motos[0].id,
          fechaServicio: hoy,
          kilometraje: motos[0].kilometraje || 0
        }, d => pedir('/servicios', { method: 'POST', body: JSON.stringify(d) }).then(pintarServicios));
      });

      rows.addEventListener('click', async e => {
        const edit = e.target.closest('[data-edit-serv]');
        const del = e.target.closest('[data-del-serv]');
        if (edit) {
          const s = servicios.find(x => String(x.id) === edit.dataset.editServ);
          if (!s) return;
          abrirDialogo('Editar servicio', camposServicio(true), {
            tipo: s.tipo,
            tallerId: s.taller_id || '',
            fechaServicio: s.fecha_servicio,
            kilometraje: s.kilometraje,
            costo: s.costo ?? '',
            descripcion: s.descripcion
          }, d => pedir(`/servicios/${s.id}`, { method: 'PUT', body: JSON.stringify(d) }).then(pintarServicios));
        }
        if (del) {
          const s = servicios.find(x => String(x.id) === del.dataset.delServ);
          if (!s || !confirm(`¿Eliminar el servicio de la moto ${s.placa}?`)) return;
          try { await pedir(`/servicios/${s.id}`, { method: 'DELETE' }); await pintarServicios(); }
          catch (err) { alert(err.message); }
        }
      });
    } catch (e) {
      host.innerHTML = `<div class="alfa-title">Gestión de Servicios</div><div class="alfa-panel">${escapar(e.message)}</div>`;
    }
  }
  /* Modificado por: Luis Leon | Para qué sirve: Renderiza la interfaz de Gestión de Usuarios con filtros, listado, técnicos por taller y acciones CRUD. */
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
        rows.innerHTML = filtrados.map(u => `<tr><td>${escapar(u.nombre)}</td><td>${escapar(u.documento)}</td><td>${escapar(u.correo)}</td><td>${escapar(u.rol)}</td><td>${u.rol === 'TALLER' ? `<button class="alfa-btn ghost" data-view-tecnicos="${u.id}" aria-expanded="false">${Number(u.cantidad_tecnicos || 0)} técnicos · Ver equipo</button>` : '—'}</td><td><span class="pill">${escapar(u.estado)}</span></td><td>${escapar(u.ultimo_ingreso || 'Sin ingresos')}</td><td><button class="alfa-btn ghost" data-edit="${u.id}" title="Editar" aria-label="Editar" style="display:inline-flex;align-items:center;justify-content:center;padding:6px 8px;line-height:1"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/></svg></button> <button class="alfa-btn red" data-delete="${u.id}" title="Eliminar" aria-label="Eliminar" style="display:inline-flex;align-items:center;justify-content:center;padding:6px 8px;line-height:1"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg></button></td></tr>`).join('') || '<tr><td colspan="8">No hay usuarios que coincidan con los filtros.</td></tr>';
        const contador = host.querySelector('#alfaUserCount');
        if (contador) contador.textContent = `Mostrando ${filtrados.length} de ${usuarios.length} usuarios`;
      };
      draw();
      host.querySelector('#alfaUserSearch').addEventListener('input', draw);
      host.querySelector('#alfaUserRoleFilter').addEventListener('change', draw);
      host.querySelector('#alfaUserStateFilter').addEventListener('change', draw);
  /* Modificado por: Luis Leon | Para qué sirve: Abre el diálogo para registrar un nuevo usuario y refresca el listado. */
      host.querySelector('#alfaNewUser').addEventListener('click', () => abrirDialogo('Nuevo usuario', camposUsuario(false), { rol: 'MOTERO', estado: 'ACTIVO' }, d => pedir('/usuarios', { method: 'POST', body: JSON.stringify(d) }).then(pintarUsuarios)));
  /* Modificado por: Luis Leon | Para qué sirve: Maneja los clics en ver técnicos, editar y eliminar dentro de Gestión de Usuarios. */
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

  /* Modificado por: Angela Forero / Luis Leon — Proyecto ALFA | Qué hace: Ejecuta la lógica de la función pintarDetalleHistorial dentro de la integración de ALFA. */
  function pintarDetalleHistorial(host, datos) {
    const alertas = datos.alertas || [];
    const proximo = datos.proximoMantenimiento;
    const aviso = alertas.length
      ? `<div style="padding:12px;border:1px solid ${alertas.some(a => a.nivel === 'VENCIDO') ? '#ef7373' : '#c9a24a'};border-radius:8px;color:${alertas.some(a => a.nivel === 'VENCIDO') ? '#ffaaaa' : '#ebc165'};margin-bottom:12px">${alertas.some(a => a.nivel === 'VENCIDO') ? '⚠' : '🔔'} ${alertas.map(a => escapar(a.mensaje)).join('<br>')}</div>`
      : proximo ? `<div style="padding:12px;border:1px solid #c9a24a;border-radius:8px;color:#ebc165;margin-bottom:12px">Próximo mantenimiento: ${proximo.proximo_mantenimiento_km ? `${Number(proximo.proximo_mantenimiento_km).toLocaleString('es-CO')} km` : 'sin kilometraje programado'}${proximo.proxima_fecha ? ` · ${escapar(proximo.proxima_fecha)}` : ''}</div>` : '';
    const filas = datos.historial.map(h => `<tr><td>${escapar(h.fecha_servicio)}</td><td>${Number(h.kilometraje).toLocaleString('es-CO')} km</td><td>${escapar((tiposMantenimiento.find(x => x[0] === h.tipo) || [h.tipo, h.tipo])[1])}</td><td>${escapar(h.taller || 'No informado')}</td><td>${escapar(h.tecnico || 'No informado')}</td><td>${escapar(h.descripcion)}</td><td>${h.costo == null ? '—' : `$ ${Number(h.costo).toLocaleString('es-CO')}`}</td></tr>`).join('');
    host.innerHTML = `${aviso}<div class="alfa-panel" style="overflow:auto"><table class="alfa-table"><thead><tr><th>Fecha</th><th>Kilometraje</th><th>Servicio</th><th>Taller</th><th>Técnico</th><th>Detalle</th><th>Costo</th></tr></thead><tbody>${filas || '<tr><td colspan="7">Aún no hay servicios registrados para esta moto.</td></tr>'}</tbody></table></div>`;
  }

  /* Modificado por: Angela Forero / Luis Leon — Proyecto ALFA | Qué hace: Ejecuta la lógica de la función abrirHistorial dentro de la integración de ALFA. */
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

  /* Modificado por: Angela Forero / Luis Leon — Proyecto ALFA | Qué hace: Ejecuta la lógica de la función registrarServicio dentro de la integración de ALFA. */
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

  /* Modificado por: Angela Forero / Luis Leon — Proyecto ALFA | Qué hace: Ejecuta la lógica de la función activarGestionMotos dentro de la integración de ALFA. */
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
    /* Modificado por: Angela Forero / Luis Leon — Proyecto ALFA | Qué hace: Ejecuta la lógica de la función recargar dentro de la integración de ALFA. */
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

/* ============================================================================
 * Menú lateral ALFA: eliminar duplicado no funcional y dejar el funcional 1.º
 * Realizado por: Angela Forero / Luis Leon — Proyecto ALFA
 * Para qué sirve:
 *   - Elimina el botón duplicado que no funciona y conserva el botón funcional
 *     de "Gestión de Usuarios" en primer lugar, seguido de "Gestión de Motos".
 *   - Mantiene estilo glass, cierre limpio, ajustes Admin y burbuja activa.
 * ============================================================================ */
document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('alfa-unified-sidebar-v4')) return;

  const PREF_KEY = 'alfa.theme.customizer.v2';
  const defaults = {
    accent: '#ebc165', accentRgb: '235, 193, 101', glassBlur: 16,
    glassAlpha: 0.78, bubbleMode: 'blend', surfaceMode: 'dark',
    radiusPx: 12, borderGlow: 0.52, textScale: 100
  };

  let prefs;
  try { prefs = { ...defaults, ...JSON.parse(localStorage.getItem(PREF_KEY) || '{}') }; }
  catch { prefs = { ...defaults }; }
  const savePrefs = () => { try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch {} };

  const isClosed = () => document.body.classList.contains('alfaSidebarClosed') || document.body.classList.contains('alfa-nav-collapsed');
  const isAdmin = () => {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const v = String(localStorage.getItem(localStorage.key(i) || '') || '').toUpperCase();
        if (v.includes('ADMINISTRADOR') || v.includes('"ADMIN"')) return true;
      }
      return /ADMINISTRADOR|GESTI[ÓO]N DE USUARIOS/i.test(document.body.innerText || '');
    } catch { return false; }
  };

  const iconFor = (txt) => {
    const t = txt.toLowerCase();
    if (t.includes('usuario')) return '<svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
    if (t.includes('moto')) return '<svg viewBox="0 0 24 24"><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><path d="M15 6h3l2 5h-4l-3 4H8l-2-3h5l2-6z"/></svg>';
    if (t.includes('taller')) return '<svg viewBox="0 0 24 24"><path d="M3 9l2-5h14l2 5"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/></svg>';
    if (t.includes('integral')) return '<svg viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>';
    if (t.includes('servicio')) return '<svg viewBox="0 0 24 24"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>';
    if (t.includes('salir')) return '<svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>';
    return '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
  };

  const style = document.createElement('style');
  style.id = 'alfa-unified-sidebar-v4';
  style.textContent = `
    :root {
      --alfa-accent: #ebc165; --alfa-accent-rgb: 235, 193, 101;
      --alfa-glass-blur: 16px; --alfa-glass-alpha: 0.78;
      --alfa-radius: 12px; --alfa-border-glow: 0.52; --alfa-text-scale: 100%;
      --alfa-side-w: 248px;
      --alfa-bubble-bg: linear-gradient(125deg, rgba(235,193,101,.25), rgba(225,29,72,.18), rgba(56,189,248,.20));
    }
    body.alfaSidebarClosed, body.alfa-nav-collapsed { --alfa-side-w: 68px; }
    #alfa-dashboard .alfa-dash { display: grid !important; grid-template-columns: var(--alfa-side-w) minmax(0, 1fr) !important; align-items: start !important; }
    #alfaDashboardMain, #alfa-dashboard .alfa-main { position: relative !important; z-index: 10 !important; min-width: 0 !important; margin-left: 0 !important; }
    #alfa-dashboard .alfa-side, #alfaSidebarTarget {
      position: sticky !important; top: 80px !important; height: calc(100vh - 80px) !important;
      width: var(--alfa-side-w) !important; min-width: var(--alfa-side-w) !important; max-width: var(--alfa-side-w) !important;
      padding: 16px 10px !important; z-index: 80 !important; overflow: hidden !important;
      background: linear-gradient(170deg, rgba(28,25,34,var(--alfa-glass-alpha)), rgba(11,12,16,calc(var(--alfa-glass-alpha) + .10))) !important;
      backdrop-filter: blur(var(--alfa-glass-blur)) saturate(150%) !important;
      border-right: 1px solid rgba(var(--alfa-accent-rgb), calc(var(--alfa-border-glow) * .55)) !important;
      box-sizing: border-box !important; transform: none !important; opacity: 1 !important;
    }
    #alfa-dashboard .alfa-nav { position: relative !important; display: flex !important; flex-direction: column !important; gap: 8px !important; }
    #alfa-dashboard .alfa-nav .alfa-liquid-bubble {
      position: absolute !important; left: 0; top: 0; border-radius: var(--alfa-radius) !important;
      background: var(--alfa-bubble-bg) !important; border: 1px solid rgba(var(--alfa-accent-rgb), var(--alfa-border-glow)) !important;
      pointer-events: none !important; z-index: 0 !important; opacity: 0;
      transition: transform .22s cubic-bezier(.68,-.55,.27,1.55), width .15s ease, height .15s ease, opacity .12s ease !important;
    }
    #alfa-dashboard .alfa-nav button, #alfaSidebarColorBtn, .alfa-side-footer button, #alfaLogoutBtn {
      position: relative !important; z-index: 1 !important; min-height: 42px !important;
      display: flex !important; align-items: center !important; justify-content: flex-start !important; gap: 10px !important;
      border-radius: var(--alfa-radius) !important; box-sizing: border-box !important; cursor: pointer !important;
    }
    #alfa-dashboard .alfa-nav button { background: transparent !important; border: 1px solid rgba(var(--alfa-accent-rgb), .25) !important; color: #ece6d8 !important; padding: 0 11px !important; }
    #alfa-dashboard .alfa-nav button.active, #alfa-dashboard .alfa-nav button:hover { color: var(--alfa-accent) !important; border-color: rgba(var(--alfa-accent-rgb), .65) !important; }
    .alfa-svg-ico { width: 18px; height: 18px; min-width: 18px; display: inline-flex; align-items: center; justify-content: center; }
    .alfa-svg-ico svg { width: 18px; height: 18px; stroke: var(--alfa-accent); fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
    body.alfaSidebarClosed .alfa-lbl, body.alfa-nav-collapsed .alfa-lbl { display: none !important; }
    body.alfaSidebarClosed #alfa-dashboard .alfa-nav button, body.alfa-nav-collapsed #alfa-dashboard .alfa-nav button,
    body.alfaSidebarClosed #alfaSidebarColorBtn, body.alfa-nav-collapsed #alfaSidebarColorBtn,
    body.alfaSidebarClosed .alfa-side-footer button, body.alfa-nav-collapsed .alfa-side-footer button,
    body.alfaSidebarClosed #alfaLogoutBtn, body.alfa-nav-collapsed #alfaLogoutBtn {
      width: 44px !important; height: 44px !important; padding: 0 !important; margin: 0 auto !important; justify-content: center !important; gap: 0 !important; font-size: 0 !important;
    }
    #alfaSidebarColorWrap { display: none; margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(var(--alfa-accent-rgb), .24); }
    body.alfa-is-admin #alfaSidebarColorWrap { display: block; }
    #alfaSidebarColorBtn { width: 100%; padding: 8px 11px; border: 1px solid rgba(var(--alfa-accent-rgb), .55); background: rgba(var(--alfa-accent-rgb), .10); color: var(--alfa-accent); font: 700 11px/1.2 'Space Mono', monospace; }
    #alfaColorTunePanel { position: fixed; left: 262px; bottom: 20px; z-index: 9999; width: 265px; padding: 14px; border-radius: var(--alfa-radius); border: 1px solid rgba(var(--alfa-accent-rgb), .50); background: rgba(16,16,22,.96); color: #eee; font: 12px/1.35 'Inter', sans-serif; display: none; }
    body.alfaSidebarClosed #alfaColorTunePanel, body.alfa-nav-collapsed #alfaColorTunePanel { display: none !important; }
    #alfaColorTunePanel.open { display: block; }
    #alfaColorTunePanel label { display: block; font-size: 11px; color: #cfc9bc; margin-top: 8px; }
    #alfaColorTunePanel input[type="range"] { width: 100%; accent-color: var(--alfa-accent); }
    #alfaColorTunePanel select { width: 100%; margin-top: 3px; padding: 5px 8px; border-radius: 8px; background: #1c1d26; color: #fff; }
    .alfa-swatches { display: flex; gap: 8px; margin-top: 6px; }
    .alfa-swatch { width: 22px; height: 22px; border-radius: 50%; border: 2px solid rgba(255,255,255,.3); cursor: pointer; }
    #alfaColorReset { margin-top: 10px; width: 100%; padding: 6px; border-radius: 8px; border: 1px solid rgba(255,255,255,.2); background: rgba(255,255,255,.06); color: #fff; cursor: pointer; }
    body.alfa-custom-theme .alfa-btn:not(.danger):not(.ghost), body.alfa-custom-theme #headerLoginBtn { background: var(--alfa-accent) !important; color: #12100c !important; border-radius: var(--alfa-radius) !important; }
    body.alfa-custom-theme .kpi, body.alfa-custom-theme .alfa-panel { border-color: rgba(var(--alfa-accent-rgb), calc(var(--alfa-border-glow) * .55)) !important; border-radius: calc(var(--alfa-radius) + 2px) !important; }
    body.alfa-custom-theme.alfa-surface-graphite #alfa-dashboard { background: #14171f !important; }
    body.alfa-custom-theme #alfaDashboardMain { font-size: var(--alfa-text-scale) !important; }
  `;
  document.head.appendChild(style);

  const applyVars = () => {
    const r = document.documentElement.style;
    r.setProperty('--alfa-accent', prefs.accent); r.setProperty('--alfa-accent-rgb', prefs.accentRgb);
    r.setProperty('--alfa-glass-blur', `${prefs.glassBlur}px`); r.setProperty('--alfa-glass-alpha', String(prefs.glassAlpha));
    r.setProperty('--alfa-radius', `${prefs.radiusPx}px`); r.setProperty('--alfa-border-glow', String(prefs.borderGlow));
    r.setProperty('--alfa-text-scale', `${prefs.textScale}%`);
    r.setProperty('--alfa-bubble-bg',
      prefs.bubbleMode === 'gold' ? `linear-gradient(125deg, rgba(${prefs.accentRgb},.34), rgba(${prefs.accentRgb},.14))`
      : prefs.bubbleMode === 'glass' ? 'linear-gradient(135deg, rgba(255,255,255,.20), rgba(255,255,255,.06))'
      : `linear-gradient(125deg, rgba(${prefs.accentRgb},.25), rgba(225,29,72,.18), rgba(56,189,248,.20))`);
    document.body.classList.add('alfa-custom-theme');
    document.body.classList.toggle('alfa-surface-graphite', prefs.surfaceMode === 'graphite');
    document.body.classList.toggle('alfa-is-admin', isAdmin());
  };

  const syncUI = (clickedBtn = null) => {
    applyVars();
    if (isClosed()) document.getElementById('alfaColorTunePanel')?.classList.remove('open');

    const side = document.querySelector('#alfa-dashboard .alfa-side, #alfaSidebarTarget');
    if (side && !document.getElementById('alfaSidebarColorWrap')) {
      const wrap = document.createElement('div');
      wrap.id = 'alfaSidebarColorWrap';
      wrap.innerHTML = `<button id="alfaSidebarColorBtn" type="button"><span class="alfa-svg-ico">${iconFor('ajustes')}</span><span class="alfa-lbl">Colores / Glass</span></button>`;
      const footer = side.querySelector('.alfa-side-footer');
      (footer && footer.parentElement === side) ? footer.insertAdjacentElement('beforebegin', wrap) : side.appendChild(wrap);

      const panel = document.createElement('div');
      panel.id = 'alfaColorTunePanel';
      panel.innerHTML = `
        <div style="font-weight:700;color:var(--alfa-accent);font-size:11px;">Ajustes visuales ALFA (Admin)</div>
        <label>Color de acento</label>
        <div class="alfa-swatches">
          <button type="button" class="alfa-swatch" data-c="#ebc165" data-rgb="235, 193, 101" style="background:#ebc165"></button>
          <button type="button" class="alfa-swatch" data-c="#e11d48" data-rgb="225, 29, 72" style="background:#e11d48"></button>
          <button type="button" class="alfa-swatch" data-c="#38bdf8" data-rgb="56, 189, 248" style="background:#38bdf8"></button>
          <button type="button" class="alfa-swatch" data-c="#10b981" data-rgb="16, 185, 129" style="background:#10b981"></button>
        </div>
        <label>Burbuja</label>
        <select id="alfaBubbleSelect"><option value="blend">Multicolor suave</option><option value="gold">Acento metálico</option><option value="glass">Cristal neutro</option></select>
        <label>Fondo</label>
        <select id="alfaSurfaceSelect"><option value="dark">Negro profundo</option><option value="graphite">Grafito / metal</option></select>
        <label>Desenfoque (<span id="alfaBlurVal">${prefs.glassBlur}</span>px)</label>
        <input id="alfaBlurRange" type="range" min="4" max="28" value="${prefs.glassBlur}">
        <label>Transparencia (<span id="alfaAlphaVal">${Math.round(prefs.glassAlpha * 100)}</span>%)</label>
        <input id="alfaAlphaRange" type="range" min="45" max="95" value="${Math.round(prefs.glassAlpha * 100)}">
        <label>Redondez (<span id="alfaRadiusVal">${prefs.radiusPx}</span>px)</label>
        <input id="alfaRadiusRange" type="range" min="4" max="22" value="${prefs.radiusPx}">
        <label>Bordes (<span id="alfaGlowVal">${Math.round(prefs.borderGlow * 100)}</span>%)</label>
        <input id="alfaGlowRange" type="range" min="15" max="95" value="${Math.round(prefs.borderGlow * 100)}">
        <label>Lectura (<span id="alfaScaleVal">${prefs.textScale}</span>%)</label>
        <input id="alfaScaleRange" type="range" min="90" max="115" value="${prefs.textScale}">
        <button id="alfaColorReset" type="button">Restablecer</button>
      `;
      document.body.appendChild(panel);
      wrap.querySelector('#alfaSidebarColorBtn').addEventListener('click', () => { if (isAdmin() && !isClosed()) panel.classList.toggle('open'); });
      panel.querySelectorAll('.alfa-swatch').forEach((s) => s.addEventListener('click', () => { prefs.accent = s.dataset.c; prefs.accentRgb = s.dataset.rgb; savePrefs(); applyVars(); }));
      const bSel = panel.querySelector('#alfaBubbleSelect'), sSel = panel.querySelector('#alfaSurfaceSelect');
      const blurR = panel.querySelector('#alfaBlurRange'), alphaR = panel.querySelector('#alfaAlphaRange');
      const radR = panel.querySelector('#alfaRadiusRange'), glowR = panel.querySelector('#alfaGlowRange'), scaleR = panel.querySelector('#alfaScaleRange');
      bSel.value = prefs.bubbleMode; sSel.value = prefs.surfaceMode;
      bSel.addEventListener('change', () => { prefs.bubbleMode = bSel.value; savePrefs(); applyVars(); });
      sSel.addEventListener('change', () => { prefs.surfaceMode = sSel.value; savePrefs(); applyVars(); });
      blurR.addEventListener('input', () => { prefs.glassBlur = +blurR.value; panel.querySelector('#alfaBlurVal').textContent = blurR.value; savePrefs(); applyVars(); });
      alphaR.addEventListener('input', () => { prefs.glassAlpha = +alphaR.value / 100; panel.querySelector('#alfaAlphaVal').textContent = alphaR.value; savePrefs(); applyVars(); });
      radR.addEventListener('input', () => { prefs.radiusPx = +radR.value; panel.querySelector('#alfaRadiusVal').textContent = radR.value; savePrefs(); applyVars(); });
      glowR.addEventListener('input', () => { prefs.borderGlow = +glowR.value / 100; panel.querySelector('#alfaGlowVal').textContent = glowR.value; savePrefs(); applyVars(); });
      scaleR.addEventListener('input', () => { prefs.textScale = +scaleR.value; panel.querySelector('#alfaScaleVal').textContent = scaleR.value; savePrefs(); applyVars(); });
      panel.querySelector('#alfaColorReset').addEventListener('click', () => { prefs = { ...defaults }; savePrefs(); applyVars(); });
    }

    const logoutBtn = document.querySelector('#alfa-dashboard .alfa-side-footer button, #alfaLogoutBtn');
    if (logoutBtn && !logoutBtn.querySelector('.alfa-svg-ico')) {
      const lbl = (logoutBtn.textContent || 'SALIR DEL SISTEMA').trim();
      logoutBtn.innerHTML = `<span class="alfa-svg-ico">${iconFor('salir')}</span><span class="alfa-lbl">${lbl}</span>`;
    }

    const nav = document.querySelector('#alfa-dashboard .alfa-nav');
    if (!nav) return;
    let bubble = nav.querySelector('.alfa-liquid-bubble');
    if (!bubble) { bubble = document.createElement('div'); bubble.className = 'alfa-liquid-bubble'; nav.prepend(bubble); }

    // Conservar el botón funcional (priorizando el que tenga data-view="usuarios" o el que ya estaba activo) y eliminar el duplicado que no sirve
    const groups = new Map();
    Array.from(nav.querySelectorAll('button')).forEach((btn) => {
      const rawLbl = (btn.dataset.alfaTip || btn.textContent || '').replace(/^[^\p{L}\p{N}]+/gu, '').trim();
      const key = (btn.dataset.view || rawLbl || '').toLowerCase();
      if (!key) return;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push({ btn, rawLbl });
    });

    const uniqueBtns = [];
    groups.forEach((items) => {
      // Si hay duplicados, conservar el que tiene data-view o el que está activo; si ambos o ninguno, conservar el primero o el funcional
      let keepIdx = items.findIndex((x) => x.btn.classList.contains('active'));
      if (keepIdx === -1) keepIdx = items.findIndex((x) => Boolean(x.btn.dataset.view));
      if (keepIdx === -1) keepIdx = 0;

      const keeper = items[keepIdx];
      const removed = items.filter((_, idx) => idx !== keepIdx);
      removed.forEach((item) => item.btn.remove());

      // Si el botón conservado no tenía listener propio y había otro, asegurar que active su vista
      if (removed.length > 0 && typeof window.renderView === 'function') {
        const viewName = keeper.btn.dataset.view || (keeper.rawLbl.toLowerCase().includes('usuario') ? 'usuarios' : '');
        if (viewName && !keeper.btn.dataset.alfaBoundView) {
          keeper.btn.dataset.alfaBoundView = '1';
          keeper.btn.addEventListener('click', () => window.renderView(viewName));
        }
      }

      if (keeper.rawLbl) {
        keeper.btn.dataset.alfaTip = keeper.rawLbl;
        if (!keeper.btn.querySelector('.alfa-svg-ico')) {
          keeper.btn.innerHTML = `<span class="alfa-svg-ico">${iconFor(keeper.rawLbl)}</span><span class="alfa-lbl">${keeper.rawLbl}</span>`;
        }
      }
      uniqueBtns.push(keeper.btn);
    });

    const rank = (btn) => {
      const v = (btn.dataset.view || '').toLowerCase();
      const t = (btn.dataset.alfaTip || btn.textContent || '').toLowerCase();
      if (v === 'usuarios' || t.includes('usuarios')) return 0;
      if (v === 'motos' || t.includes('motos')) return 1;
      return 2;
    };

    const sorted = [...uniqueBtns].sort((a, b) => rank(a) - rank(b));
    sorted.forEach((btn) => nav.appendChild(btn));

    const visibleBtns = sorted.filter((b) => getComputedStyle(b).display !== 'none');
    if (!visibleBtns.length) { bubble.style.opacity = '0'; return; }

    if (clickedBtn && nav.contains(clickedBtn)) {
      visibleBtns.forEach((b) => b.classList.toggle('active', b === clickedBtn));
    }

    const active = visibleBtns.find((b) => b.classList.contains('active')) || visibleBtns[0];
    if (active && active.offsetHeight) {
      bubble.style.opacity = '1';
      bubble.style.width = `${active.offsetWidth}px`;
      bubble.style.height = `${active.offsetHeight}px`;
      bubble.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`;
    }
  };

  syncUI();
  setTimeout(syncUI, 150);
  setTimeout(syncUI, 450);
  window.addEventListener('resize', () => syncUI());
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('#alfa-dashboard .alfa-nav button, #alfaSidebarToggle');
    if (!btn) return;
    const isNav = btn.matches('#alfa-dashboard .alfa-nav button');
    setTimeout(() => syncUI(isNav ? btn : null), 30);
    setTimeout(() => syncUI(isNav ? btn : null), 180);
  });
});


/* ============================================================================
 * Burbuja del menú lateral ALFA: desplazamiento por todos los módulos visibles
 * Realizado por: Angela Forero / Luis Leon — Proyecto ALFA
 * Para qué sirve:
 *   - Garantiza que la burbuja se desplace al hacer clic en cualquier botón
 *     visible de .alfa-nav, aunque el módulo no tenga clase .active previa.
 *   - Mantiene el efecto glass, el cierre limpio y el botón de ajustes Admin.
 * ============================================================================ */
document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('alfa-bubble-all-modules')) return;

  const PREF_KEY = 'alfa.theme.customizer.v2';
  const defaults = {
    accent: '#ebc165', accentRgb: '235, 193, 101', glassBlur: 16,
    glassAlpha: 0.78, bubbleMode: 'blend', surfaceMode: 'dark',
    radiusPx: 12, borderGlow: 0.52, textScale: 100
  };

  let prefs;
  try { prefs = { ...defaults, ...JSON.parse(localStorage.getItem(PREF_KEY) || '{}') }; }
  catch { prefs = { ...defaults }; }
  const savePrefs = () => { try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch {} };

  const isClosed = () => document.body.classList.contains('alfaSidebarClosed') || document.body.classList.contains('alfa-nav-collapsed');
  const isAdmin = () => {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const v = String(localStorage.getItem(localStorage.key(i) || '') || '').toUpperCase();
        if (v.includes('ADMINISTRADOR') || v.includes('"ADMIN"')) return true;
      }
      return /ADMINISTRADOR|GESTI[ÓO]N DE USUARIOS/i.test(document.body.innerText || '');
    } catch { return false; }
  };

  const iconFor = (txt) => {
    const t = txt.toLowerCase();
    if (t.includes('usuario')) return '<svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
    if (t.includes('moto')) return '<svg viewBox="0 0 24 24"><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><path d="M15 6h3l2 5h-4l-3 4H8l-2-3h5l2-6z"/></svg>';
    if (t.includes('taller')) return '<svg viewBox="0 0 24 24"><path d="M3 9l2-5h14l2 5"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/></svg>';
    if (t.includes('integral')) return '<svg viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>';
    if (t.includes('servicio')) return '<svg viewBox="0 0 24 24"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>';
    if (t.includes('salir')) return '<svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>';
    return '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
  };

  const style = document.createElement('style');
  style.id = 'alfa-bubble-all-modules';
  style.textContent = `
    :root {
      --alfa-accent: #ebc165; --alfa-accent-rgb: 235, 193, 101;
      --alfa-glass-blur: 16px; --alfa-glass-alpha: 0.78;
      --alfa-radius: 12px; --alfa-border-glow: 0.52; --alfa-text-scale: 100%;
      --alfa-side-w: 248px;
      --alfa-bubble-bg: linear-gradient(125deg, rgba(235,193,101,.25), rgba(225,29,72,.18), rgba(56,189,248,.20));
    }
    body.alfaSidebarClosed, body.alfa-nav-collapsed { --alfa-side-w: 68px; }
    #alfa-dashboard .alfa-dash { display: grid !important; grid-template-columns: var(--alfa-side-w) minmax(0, 1fr) !important; align-items: start !important; }
    #alfaDashboardMain, #alfa-dashboard .alfa-main { position: relative !important; z-index: 10 !important; min-width: 0 !important; margin-left: 0 !important; }
    #alfa-dashboard .alfa-side, #alfaSidebarTarget {
      position: sticky !important; top: 80px !important; height: calc(100vh - 80px) !important;
      width: var(--alfa-side-w) !important; min-width: var(--alfa-side-w) !important; max-width: var(--alfa-side-w) !important;
      padding: 16px 10px !important; z-index: 80 !important; overflow: hidden !important;
      background: linear-gradient(170deg, rgba(28,25,34,var(--alfa-glass-alpha)), rgba(11,12,16,calc(var(--alfa-glass-alpha) + .10))) !important;
      backdrop-filter: blur(var(--alfa-glass-blur)) saturate(150%) !important;
      border-right: 1px solid rgba(var(--alfa-accent-rgb), calc(var(--alfa-border-glow) * .55)) !important;
      box-sizing: border-box !important; transform: none !important; opacity: 1 !important;
    }
    #alfa-dashboard .alfa-nav { position: relative !important; display: flex !important; flex-direction: column !important; gap: 8px !important; }
    #alfa-dashboard .alfa-nav .alfa-liquid-bubble {
      position: absolute !important; left: 0; top: 0; border-radius: var(--alfa-radius) !important;
      background: var(--alfa-bubble-bg) !important; border: 1px solid rgba(var(--alfa-accent-rgb), var(--alfa-border-glow)) !important;
      pointer-events: none !important; z-index: 0 !important; opacity: 0;
      transition: transform .22s cubic-bezier(.68,-.55,.27,1.55), width .15s ease, height .15s ease, opacity .12s ease !important;
    }
    #alfa-dashboard .alfa-nav button, #alfaSidebarColorBtn, .alfa-side-footer button, #alfaLogoutBtn {
      position: relative !important; z-index: 1 !important; min-height: 42px !important;
      display: flex !important; align-items: center !important; justify-content: flex-start !important; gap: 10px !important;
      border-radius: var(--alfa-radius) !important; box-sizing: border-box !important; cursor: pointer !important;
    }
    #alfa-dashboard .alfa-nav button { background: transparent !important; border: 1px solid rgba(var(--alfa-accent-rgb), .25) !important; color: #ece6d8 !important; padding: 0 11px !important; }
    #alfa-dashboard .alfa-nav button.active, #alfa-dashboard .alfa-nav button:hover, #alfa-dashboard .alfa-nav button.alfa-bubble-target {
      color: var(--alfa-accent) !important; border-color: rgba(var(--alfa-accent-rgb), .65) !important;
    }
    .alfa-svg-ico { width: 18px; height: 18px; min-width: 18px; display: inline-flex; align-items: center; justify-content: center; }
    .alfa-svg-ico svg { width: 18px; height: 18px; stroke: var(--alfa-accent); fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
    body.alfaSidebarClosed .alfa-lbl, body.alfa-nav-collapsed .alfa-lbl { display: none !important; }
    body.alfaSidebarClosed #alfa-dashboard .alfa-nav button, body.alfa-nav-collapsed #alfa-dashboard .alfa-nav button,
    body.alfaSidebarClosed #alfaSidebarColorBtn, body.alfa-nav-collapsed #alfaSidebarColorBtn,
    body.alfaSidebarClosed .alfa-side-footer button, body.alfa-nav-collapsed .alfa-side-footer button,
    body.alfaSidebarClosed #alfaLogoutBtn, body.alfa-nav-collapsed #alfaLogoutBtn {
      width: 44px !important; height: 44px !important; padding: 0 !important; margin: 0 auto !important; justify-content: center !important; gap: 0 !important; font-size: 0 !important;
    }
    #alfaSidebarColorWrap { display: none; margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(var(--alfa-accent-rgb), .24); }
    body.alfa-is-admin #alfaSidebarColorWrap { display: block; }
    #alfaSidebarColorBtn { width: 100%; padding: 8px 11px; border: 1px solid rgba(var(--alfa-accent-rgb), .55); background: rgba(var(--alfa-accent-rgb), .10); color: var(--alfa-accent); font: 700 11px/1.2 'Space Mono', monospace; }
    #alfaColorTunePanel { position: fixed; left: 262px; bottom: 20px; z-index: 9999; width: 265px; padding: 14px; border-radius: var(--alfa-radius); border: 1px solid rgba(var(--alfa-accent-rgb), .50); background: rgba(16,16,22,.96); color: #eee; font: 12px/1.35 'Inter', sans-serif; display: none; }
    body.alfaSidebarClosed #alfaColorTunePanel, body.alfa-nav-collapsed #alfaColorTunePanel { display: none !important; }
    #alfaColorTunePanel.open { display: block; }
    #alfaColorTunePanel label { display: block; font-size: 11px; color: #cfc9bc; margin-top: 8px; }
    #alfaColorTunePanel input[type="range"] { width: 100%; accent-color: var(--alfa-accent); }
    #alfaColorTunePanel select { width: 100%; margin-top: 3px; padding: 5px 8px; border-radius: 8px; background: #1c1d26; color: #fff; }
    .alfa-swatches { display: flex; gap: 8px; margin-top: 6px; }
    .alfa-swatch { width: 22px; height: 22px; border-radius: 50%; border: 2px solid rgba(255,255,255,.3); cursor: pointer; }
    #alfaColorReset { margin-top: 10px; width: 100%; padding: 6px; border-radius: 8px; border: 1px solid rgba(255,255,255,.2); background: rgba(255,255,255,.06); color: #fff; cursor: pointer; }
    body.alfa-custom-theme .alfa-btn:not(.danger):not(.ghost), body.alfa-custom-theme #headerLoginBtn { background: var(--alfa-accent) !important; color: #12100c !important; border-radius: var(--alfa-radius) !important; }
    body.alfa-custom-theme .kpi, body.alfa-custom-theme .alfa-panel { border-color: rgba(var(--alfa-accent-rgb), calc(var(--alfa-border-glow) * .55)) !important; border-radius: calc(var(--alfa-radius) + 2px) !important; }
    body.alfa-custom-theme.alfa-surface-graphite #alfa-dashboard { background: #14171f !important; }
    body.alfa-custom-theme #alfaDashboardMain { font-size: var(--alfa-text-scale) !important; }
  `;
  document.head.appendChild(style);

  let selectedKey = '';

  const applyVars = () => {
    const r = document.documentElement.style;
    r.setProperty('--alfa-accent', prefs.accent); r.setProperty('--alfa-accent-rgb', prefs.accentRgb);
    r.setProperty('--alfa-glass-blur', `${prefs.glassBlur}px`); r.setProperty('--alfa-glass-alpha', String(prefs.glassAlpha));
    r.setProperty('--alfa-radius', `${prefs.radiusPx}px`); r.setProperty('--alfa-border-glow', String(prefs.borderGlow));
    r.setProperty('--alfa-text-scale', `${prefs.textScale}%`);
    r.setProperty('--alfa-bubble-bg',
      prefs.bubbleMode === 'gold' ? `linear-gradient(125deg, rgba(${prefs.accentRgb},.34), rgba(${prefs.accentRgb},.14))`
      : prefs.bubbleMode === 'glass' ? 'linear-gradient(135deg, rgba(255,255,255,.20), rgba(255,255,255,.06))'
      : `linear-gradient(125deg, rgba(${prefs.accentRgb},.25), rgba(225,29,72,.18), rgba(56,189,248,.20))`);
    document.body.classList.add('alfa-custom-theme');
    document.body.classList.toggle('alfa-surface-graphite', prefs.surfaceMode === 'graphite');
    document.body.classList.toggle('alfa-is-admin', isAdmin());
  };

  const syncUI = (clickedBtn = null) => {
    applyVars();
    if (isClosed()) document.getElementById('alfaColorTunePanel')?.classList.remove('open');

    const side = document.querySelector('#alfa-dashboard .alfa-side, #alfaSidebarTarget');
    if (side && !document.getElementById('alfaSidebarColorWrap')) {
      const wrap = document.createElement('div');
      wrap.id = 'alfaSidebarColorWrap';
      wrap.innerHTML = `<button id="alfaSidebarColorBtn" type="button"><span class="alfa-svg-ico">${iconFor('ajustes')}</span><span class="alfa-lbl">Colores / Glass</span></button>`;
      const footer = side.querySelector('.alfa-side-footer');
      (footer && footer.parentElement === side) ? footer.insertAdjacentElement('beforebegin', wrap) : side.appendChild(wrap);

      const panel = document.createElement('div');
      panel.id = 'alfaColorTunePanel';
      panel.innerHTML = `
        <div style="font-weight:700;color:var(--alfa-accent);font-size:11px;">Ajustes visuales ALFA (Admin)</div>
        <label>Color de acento</label>
        <div class="alfa-swatches">
          <button type="button" class="alfa-swatch" data-c="#ebc165" data-rgb="235, 193, 101" style="background:#ebc165"></button>
          <button type="button" class="alfa-swatch" data-c="#e11d48" data-rgb="225, 29, 72" style="background:#e11d48"></button>
          <button type="button" class="alfa-swatch" data-c="#38bdf8" data-rgb="56, 189, 248" style="background:#38bdf8"></button>
          <button type="button" class="alfa-swatch" data-c="#10b981" data-rgb="16, 185, 129" style="background:#10b981"></button>
        </div>
        <label>Burbuja</label>
        <select id="alfaBubbleSelect"><option value="blend">Multicolor suave</option><option value="gold">Acento metálico</option><option value="glass">Cristal neutro</option></select>
        <label>Fondo</label>
        <select id="alfaSurfaceSelect"><option value="dark">Negro profundo</option><option value="graphite">Grafito / metal</option></select>
        <label>Desenfoque (<span id="alfaBlurVal">${prefs.glassBlur}</span>px)</label>
        <input id="alfaBlurRange" type="range" min="4" max="28" value="${prefs.glassBlur}">
        <label>Transparencia (<span id="alfaAlphaVal">${Math.round(prefs.glassAlpha * 100)}</span>%)</label>
        <input id="alfaAlphaRange" type="range" min="45" max="95" value="${Math.round(prefs.glassAlpha * 100)}">
        <label>Redondez (<span id="alfaRadiusVal">${prefs.radiusPx}</span>px)</label>
        <input id="alfaRadiusRange" type="range" min="4" max="22" value="${prefs.radiusPx}">
        <label>Bordes (<span id="alfaGlowVal">${Math.round(prefs.borderGlow * 100)}</span>%)</label>
        <input id="alfaGlowRange" type="range" min="15" max="95" value="${Math.round(prefs.borderGlow * 100)}">
        <label>Lectura (<span id="alfaScaleVal">${prefs.textScale}</span>%)</label>
        <input id="alfaScaleRange" type="range" min="90" max="115" value="${prefs.textScale}">
        <button id="alfaColorReset" type="button">Restablecer</button>
      `;
      document.body.appendChild(panel);
      wrap.querySelector('#alfaSidebarColorBtn').addEventListener('click', () => { if (isAdmin() && !isClosed()) panel.classList.toggle('open'); });
      panel.querySelectorAll('.alfa-swatch').forEach((s) => s.addEventListener('click', () => { prefs.accent = s.dataset.c; prefs.accentRgb = s.dataset.rgb; savePrefs(); applyVars(); }));
      const bSel = panel.querySelector('#alfaBubbleSelect'), sSel = panel.querySelector('#alfaSurfaceSelect');
      const blurR = panel.querySelector('#alfaBlurRange'), alphaR = panel.querySelector('#alfaAlphaRange');
      const radR = panel.querySelector('#alfaRadiusRange'), glowR = panel.querySelector('#alfaGlowRange'), scaleR = panel.querySelector('#alfaScaleRange');
      bSel.value = prefs.bubbleMode; sSel.value = prefs.surfaceMode;
      bSel.addEventListener('change', () => { prefs.bubbleMode = bSel.value; savePrefs(); applyVars(); });
      sSel.addEventListener('change', () => { prefs.surfaceMode = sSel.value; savePrefs(); applyVars(); });
      blurR.addEventListener('input', () => { prefs.glassBlur = +blurR.value; panel.querySelector('#alfaBlurVal').textContent = blurR.value; savePrefs(); applyVars(); });
      alphaR.addEventListener('input', () => { prefs.glassAlpha = +alphaR.value / 100; panel.querySelector('#alfaAlphaVal').textContent = alphaR.value; savePrefs(); applyVars(); });
      radR.addEventListener('input', () => { prefs.radiusPx = +radR.value; panel.querySelector('#alfaRadiusVal').textContent = radR.value; savePrefs(); applyVars(); });
      glowR.addEventListener('input', () => { prefs.borderGlow = +glowR.value / 100; panel.querySelector('#alfaGlowVal').textContent = glowR.value; savePrefs(); applyVars(); });
      scaleR.addEventListener('input', () => { prefs.textScale = +scaleR.value; panel.querySelector('#alfaScaleVal').textContent = scaleR.value; savePrefs(); applyVars(); });
      panel.querySelector('#alfaColorReset').addEventListener('click', () => { prefs = { ...defaults }; savePrefs(); applyVars(); });
    }

    const logoutBtn = document.querySelector('#alfa-dashboard .alfa-side-footer button, #alfaLogoutBtn');
    if (logoutBtn && !logoutBtn.querySelector('.alfa-svg-ico')) {
      const lbl = (logoutBtn.textContent || 'SALIR DEL SISTEMA').trim();
      logoutBtn.innerHTML = `<span class="alfa-svg-ico">${iconFor('salir')}</span><span class="alfa-lbl">${lbl}</span>`;
    }

    const nav = document.querySelector('#alfa-dashboard .alfa-nav');
    if (!nav) return;
    let bubble = nav.querySelector('.alfa-liquid-bubble');
    if (!bubble) { bubble = document.createElement('div'); bubble.className = 'alfa-liquid-bubble'; nav.prepend(bubble); }

    const allBtns = Array.from(nav.querySelectorAll('button'));
    allBtns.forEach((btn) => {
      const rawLbl = (btn.dataset.alfaTip || btn.textContent || '').replace(/^[^\p{L}\p{N}]+/gu, '').trim();
      const key = (btn.dataset.view || rawLbl || '').toLowerCase();
      if (rawLbl) {
        btn.dataset.alfaTip = rawLbl;
        if (!btn.querySelector('.alfa-svg-ico')) {
          btn.innerHTML = `<span class="alfa-svg-ico">${iconFor(rawLbl)}</span><span class="alfa-lbl">${rawLbl}</span>`;
        }
      }
      if (!btn.dataset.alfaKey && key) btn.dataset.alfaKey = key;
    });

    const visibleBtns = allBtns.filter((b) => getComputedStyle(b).display !== 'none');
    if (!visibleBtns.length) { bubble.style.opacity = '0'; return; }

    if (clickedBtn && visibleBtns.includes(clickedBtn)) {
      selectedKey = clickedBtn.dataset.alfaKey || '';
      visibleBtns.forEach((b) => b.classList.toggle('alfa-bubble-target', b === clickedBtn));
    }

    const target =
      (clickedBtn && visibleBtns.includes(clickedBtn) ? clickedBtn : null) ||
      (selectedKey ? visibleBtns.find((b) => b.dataset.alfaKey === selectedKey) : null) ||
      visibleBtns.find((b) => b.classList.contains('alfa-bubble-target')) ||
      visibleBtns.find((b) => b.classList.contains('active')) ||
      visibleBtns[0];

    if (!target || !target.offsetHeight) return;

    bubble.style.opacity = '1';
    bubble.style.width = `${target.offsetWidth}px`;
    bubble.style.height = `${target.offsetHeight}px`;
    bubble.style.transform = `translate(${target.offsetLeft}px, ${target.offsetTop}px)`;
  };

  syncUI();
  setTimeout(syncUI, 150);
  setTimeout(syncUI, 450);
  window.addEventListener('resize', () => syncUI());
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('#alfa-dashboard .alfa-nav button, #alfaSidebarToggle');
    if (!btn) return;
    const isNav = btn.matches('#alfa-dashboard .alfa-nav button');
    setTimeout(() => syncUI(isNav ? btn : null), 20);
    setTimeout(() => syncUI(isNav ? btn : null), 140);
  });
});

/* ============================================================================
 * Burbuja del menú lateral ALFA: visible en Gestión de Usuarios y Motos
 * Realizado por: Angela Forero / Luis Leon — Proyecto ALFA
 * Para qué sirve:
 *   - Asegura que la burbuja se posicione y sea visible también al entrar
 *     a "Gestión de Usuarios" y "Gestión de Motos", re-sincronizando tras
 *     renderizados asíncronos de esos módulos.
 * ============================================================================ */
document.addEventListener('DOMContentLoaded', () => {
  const bubbleStyleId = 'alfa-bubble-users-motos-fix';
  if (!document.getElementById(bubbleStyleId)) {
    const st = document.createElement('style');
    st.id = bubbleStyleId;
    st.textContent = `
      #alfa-dashboard .alfa-nav {
        position: relative !important;
        display: flex !important;
        flex-direction: column !important;
        gap: 8px !important;
      }
      #alfa-dashboard .alfa-nav .alfa-liquid-bubble {
        position: absolute !important;
        left: 0 !important;
        top: 0 !important;
        border-radius: 10px !important;
        background: linear-gradient(125deg, rgba(235,193,101,.32), rgba(225,29,72,.20), rgba(56,189,248,.22)) !important;
        border: 1px solid rgba(235,193,101,.75) !important;
        box-shadow: 0 0 14px rgba(235,193,101,.25) !important;
        pointer-events: none !important;
        z-index: 0 !important;
        transition: transform .22s cubic-bezier(.68,-.55,.27,1.55), width .15s ease, height .15s ease, opacity .12s ease !important;
      }
      #alfa-dashboard .alfa-nav button {
        position: relative !important;
        z-index: 1 !important;
        background: transparent !important;
      }
    `;
    document.head.appendChild(st);
  }

  let currentKey = '';

  const placeBubble = (clickedBtn = null) => {
    const nav = document.querySelector('#alfa-dashboard .alfa-nav');
    if (!nav) return;

    let bubble = nav.querySelector('.alfa-liquid-bubble');
    if (!bubble) {
      bubble = document.createElement('div');
      bubble.className = 'alfa-liquid-bubble';
      nav.prepend(bubble);
    }

    const visibleBtns = Array.from(nav.querySelectorAll('button'))
      .filter((b) => !b.classList.contains('alfa-liquid-bubble') && getComputedStyle(b).display !== 'none');

    if (!visibleBtns.length) {
      bubble.style.opacity = '0';
      return;
    }

    visibleBtns.forEach((b) => {
      if (!b.dataset.alfaKey) {
        const cleanTxt = (b.textContent || '').replace(/^[^\p{L}\p{N}]+/gu, '').trim().toLowerCase();
        b.dataset.alfaKey = (b.dataset.view || cleanTxt || '').toLowerCase();
      }
    });

    if (clickedBtn && visibleBtns.includes(clickedBtn)) {
      currentKey = clickedBtn.dataset.alfaKey || '';
      visibleBtns.forEach((b) => b.classList.toggle('active', b === clickedBtn));
    }

    const target =
      (clickedBtn && visibleBtns.includes(clickedBtn) ? clickedBtn : null) ||
      (currentKey ? visibleBtns.find((b) => b.dataset.alfaKey === currentKey) : null) ||
      visibleBtns.find((b) => b.classList.contains('active')) ||
      visibleBtns[0];

    if (!target) return;

    // Esperar un frame si aún no tiene alto calculado
    const h = target.offsetHeight || target.getBoundingClientRect().height;
    const w = target.offsetWidth || target.getBoundingClientRect().width;
    if (!w || !h) {
      requestAnimationFrame(() => placeBubble(target));
      return;
    }

    const navRect = nav.getBoundingClientRect();
    const btnRect = target.getBoundingClientRect();
    const left = btnRect.left - navRect.left;
    const top = btnRect.top - navRect.top;

    bubble.style.opacity = '1';
    bubble.style.width = `${Math.round(w)}px`;
    bubble.style.height = `${Math.round(h)}px`;
    bubble.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
  };

  // Re-sincronizar cuando cambie el contenido del dashboard (útil al cargar Usuarios o Motos)
  const dashContent = document.getElementById('dash-content');
  if (dashContent && typeof MutationObserver !== 'undefined') {
    const mo = new MutationObserver(() => {
      setTimeout(() => placeBubble(), 30);
    });
    mo.observe(dashContent, { childList: true, subtree: false });
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('#alfa-dashboard .alfa-nav button');
    if (!btn) return;
    currentKey = btn.dataset.alfaKey || (btn.dataset.view || '').toLowerCase();
    placeBubble(btn);
    [60, 180, 400].forEach((ms) => setTimeout(() => placeBubble(btn), ms));
  });

  window.addEventListener('resize', () => placeBubble());
  setTimeout(() => placeBubble(), 150);
  setTimeout(() => placeBubble(), 500);
});
/* === Recuperación de contraseña por correo (Ethereal + JWT) === */
(function () {
  function crearModalBase(id, contenidoHtml) {
    document.getElementById(id)?.remove();
    const overlay = document.createElement('div');
    overlay.id = id;
    overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(8,12,18,0.82);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;';
    overlay.innerHTML = `
      <div style="width:100%;max-width:440px;background:#111827;border:1px solid rgba(235,193,101,0.45);border-radius:12px;padding:24px;color:#f3f4f6;box-shadow:0 20px 50px rgba(0,0,0,0.6);position:relative;font-family:inherit;">
        <button type="button" data-close-modal style="position:absolute;top:12px;right:14px;background:none;border:none;color:#9ca3af;font-size:20px;cursor:pointer;">✕</button>
        ${contenidoHtml}
      </div>`;
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.closest('[data-close-modal]')) overlay.remove();
    });
    document.body.appendChild(overlay);
    return overlay;
  }

  function abrirModalRecuperar() {
    const correoInicial = document.getElementById('hubUsername')?.value?.trim() || '';
    const modal = crearModalBase('alfaForgotModal', `
      <h3 style="margin:0 0 8px;font-size:20px;color:#ebc165;font-weight:700;">Recuperar contraseña</h3>
      <p style="margin:0 0 16px;font-size:13px;color:#cbd5e1;">Ingresa tu correo registrado y te enviaremos un enlace temporal (15 min) para cambiar tu contraseña.</p>
      <form id="alfaForgotForm" style="display:flex;flex-direction:column;gap:12px;">
        <input id="alfaForgotEmail" type="email" required value="${correoInicial.replace(/"/g, '&quot;')}" placeholder="tu-correo@ejemplo.com"
          style="width:100%;padding:10px 12px;border-radius:8px;border:1px solid #374151;background:#0b1116;color:#fff;font-size:14px;" />
        <button type="submit" id="alfaForgotBtn"
          style="padding:11px;border-radius:8px;border:none;background:#ebc165;color:#111827;font-weight:700;cursor:pointer;font-size:14px;">
          Enviar enlace de recuperación
        </button>
      </form>
      <div id="alfaForgotResultado" style="margin-top:14px;font-size:13px;line-height:1.5;"></div>
    `);

    const form = modal.querySelector('#alfaForgotForm');
    const resultado = modal.querySelector('#alfaForgotResultado');
    const btn = modal.querySelector('#alfaForgotBtn');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const correo = modal.querySelector('#alfaForgotEmail').value.trim();
      btn.disabled = true;
      btn.textContent = 'Enviando correo...';
      resultado.innerHTML = '';
      try {
        const res = await fetch('/api/autenticacion/recuperar', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ correo })
        });
        const cuerpo = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(cuerpo.mensaje || 'No se pudo enviar el correo.');
        const urlPreview = cuerpo?.datos?.vistaPreviaCorreo;
        resultado.innerHTML = `
          <div style="padding:10px 12px;border-radius:8px;background:rgba(16,185,129,0.14);border:1px solid rgba(16,185,129,0.4);color:#a7f3d0;">
            ${cuerpo?.datos?.mensaje || 'Correo enviado.'}
            ${urlPreview ? `<div style="margin-top:8px;"><a href="${urlPreview}" target="_blank" rel="noopener" style="color:#ebc165;font-weight:700;text-decoration:underline;">Abrir correo de prueba en Ethereal ↗</a></div>` : ''}
          </div>`;
      } catch (err) {
        resultado.innerHTML = `<div style="color:#fca5a5;">${err.message}</div>`;
      } finally {
        btn.disabled = false;
        btn.textContent = 'Enviar enlace de recuperación';
      }
    });
  }

  function abrirModalRestablecer(token) {
    const modal = crearModalBase('alfaResetModal', `
      <h3 style="margin:0 0 8px;font-size:20px;color:#ebc165;font-weight:700;">Nueva contraseña</h3>
      <p style="margin:0 0 16px;font-size:13px;color:#cbd5e1;">Escribe tu nueva contraseña (mínimo 10 caracteres).</p>
      <form id="alfaResetForm" style="display:flex;flex-direction:column;gap:12px;">
        <input id="alfaResetPass1" type="password" minlength="10" required placeholder="Nueva contraseña"
          style="width:100%;padding:10px 12px;border-radius:8px;border:1px solid #374151;background:#0b1116;color:#fff;font-size:14px;" />
        <input id="alfaResetPass2" type="password" minlength="10" required placeholder="Confirmar nueva contraseña"
          style="width:100%;padding:10px 12px;border-radius:8px;border:1px solid #374151;background:#0b1116;color:#fff;font-size:14px;" />
        <button type="submit" id="alfaResetBtn"
          style="padding:11px;border-radius:8px;border:none;background:#ebc165;color:#111827;font-weight:700;cursor:pointer;font-size:14px;">
          Guardar nueva contraseña
        </button>
      </form>
      <div id="alfaResetResultado" style="margin-top:14px;font-size:13px;"></div>
    `);

    modal.querySelector('#alfaResetForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const pass1 = modal.querySelector('#alfaResetPass1').value;
      const pass2 = modal.querySelector('#alfaResetPass2').value;
      const resultado = modal.querySelector('#alfaResetResultado');
      const btn = modal.querySelector('#alfaResetBtn');
      if (pass1 !== pass2) {
        resultado.innerHTML = '<div style="color:#fca5a5;">Las contraseñas no coinciden.</div>';
        return;
      }
      btn.disabled = true;
      btn.textContent = 'Guardando...';
      try {
        const res = await fetch('/api/autenticacion/restablecer', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, nuevaClave: pass1 })
        });
        const cuerpo = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(cuerpo.mensaje || 'No se pudo restablecer la contraseña.');
        window.history.replaceState({}, document.title, window.location.pathname);
        modal.remove();
        alert(cuerpo?.datos?.mensaje || 'Contraseña actualizada correctamente.');
        document.getElementById('headerLoginBtn')?.click();
      } catch (err) {
        resultado.innerHTML = `<div style="color:#fca5a5;">${err.message}</div>`;
        btn.disabled = false;
        btn.textContent = 'Guardar nueva contraseña';
      }
    });
  }

  function inicializarRecuperacion() {
    const btnForgot = document.querySelector('.moto-forgot');
    if (btnForgot) {
      btnForgot.removeAttribute('onclick');
      btnForgot.addEventListener('click', (e) => {
        e.preventDefault();
        abrirModalRecuperar();
      });
    }
    const resetToken = new URLSearchParams(window.location.search).get('resetToken');
    if (resetToken) abrirModalRestablecer(resetToken);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inicializarRecuperacion);
  } else {
    inicializarRecuperacion();
  }
})();









