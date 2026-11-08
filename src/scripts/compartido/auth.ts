import { getStore, saveStore } from './data';
import type { Permisos, Rol, SessionUser, StoreName } from './types';

/* =========================================================
   ALFA — Autenticación, sesión y control de acceso por rol.
   Roles: admin · motociclista · taller
   ========================================================= */

const DEMO_USERS: SessionUser[] = [
  {
    email: 'admin@alfa.com',
    password: 'Admin123*',
    role: 'admin',
    nombre: 'Carlos Ramírez',
    iniciales: 'CR',
  },
  {
    email: 'cliente@alfa.com',
    password: 'Moto123*',
    role: 'motociclista',
    nombre: 'Andrés Gómez',
    iniciales: 'AG',
    clienteNombre: 'Andrés Gómez',
  },
  {
    email: 'taller@alfa.com',
    password: 'Taller123*',
    role: 'taller',
    nombre: 'ALFA Centro',
    iniciales: 'AC',
    tallerNombre: 'ALFA Centro',
  },
];

const AUTH_KEY = 'alfa.auth.user';
/** Cuentas creadas desde el formulario "Crear cuenta" (además de las demo de arriba). */
const REGISTERED_KEY = 'alfa.auth.registered';
/** Contraseñas cambiadas desde "Recuperar contraseña" (por email, en minúsculas). */
const OVERRIDES_KEY = 'alfa.auth.pw-overrides';

/* ====== Permisos por rol ====== */
/** Cada página del dashboard expone su slug aquí. */
export const ROUTE_ACCESS: Record<Rol, string[]> = {
  admin: ['dashboard', 'usuarios', 'motocicletas', 'talleres', 'mantenimiento', 'citas', 'cotizaciones', 'pagos', 'perfil'],
  motociclista: ['dashboard', 'motocicletas', 'talleres', 'mantenimiento', 'citas', 'cotizaciones', 'pagos', 'perfil'],
  taller: ['dashboard', 'talleres', 'mantenimiento', 'citas', 'cotizaciones', 'pagos', 'perfil'],
};

/** Permisos finos por módulo y rol — controlan botones Nuevo/Editar/Eliminar. */
const ACTION_PERMS: Record<Rol, Record<string, Permisos>> = {
  admin: { all: { create: true, edit: true, delete: true } },
  motociclista: {
    motocicletas: { create: true, edit: true, delete: true },
    citas: { create: true, edit: true, delete: true },
    cotizaciones: { create: false, edit: false, delete: false },
    pagos: { create: false, edit: false, delete: false },
    talleres: { create: false, edit: false, delete: false },
    mantenimiento: { create: false, edit: false, delete: false },
  },
  taller: {
    talleres: { create: false, edit: true, delete: false }, // edita solo su propio taller
    servicios: { create: true, edit: true, delete: true },
    citas: { create: true, edit: true, delete: true },
    cotizaciones: { create: true, edit: true, delete: true },
    pagos: { create: true, edit: true, delete: false },
    mantenimiento: { create: true, edit: true, delete: true },
  },
};

export function getSession(): SessionUser | null {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    return raw ? (JSON.parse(raw) as SessionUser) : null;
  } catch {
    return null;
  }
}

function getRegistered(): SessionUser[] {
  try {
    const raw = localStorage.getItem(REGISTERED_KEY);
    return raw ? (JSON.parse(raw) as SessionUser[]) : [];
  } catch {
    return [];
  }
}

function saveRegistered(list: SessionUser[]): void {
  localStorage.setItem(REGISTERED_KEY, JSON.stringify(list));
}

function getOverrides(): Record<string, string> {
  try {
    const raw = localStorage.getItem(OVERRIDES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function setOverride(email: string, password: string): void {
  const map = getOverrides();
  map[email.toLowerCase()] = password;
  localStorage.setItem(OVERRIDES_KEY, JSON.stringify(map));
}

/** Busca la cuenta (demo o registrada) por correo, sin validar contraseña. */
function findAccount(email: string): SessionUser | null {
  const all = DEMO_USERS.concat(getRegistered());
  return all.find((u) => u.email.toLowerCase() === email.trim().toLowerCase()) || null;
}

export function emailExists(email: string): boolean {
  return findAccount(email) != null;
}

export function login(email: string, password: string): SessionUser | null {
  const found = findAccount(email);
  if (!found) return null;
  const overrides = getOverrides();
  const realPassword = overrides[found.email.toLowerCase()] ?? found.password;
  if (realPassword !== password) return null;
  localStorage.setItem(AUTH_KEY, JSON.stringify(found));
  return found;
}

export interface RegisterInput {
  nombre: string;
  email: string;
  password: string;
  telefono?: string;
}

/**
 * Crea una cuenta nueva con rol "motociclista" (los roles admin/taller los
 * asigna un administrador desde Usuarios). También agrega el registro a
 * ALFA_DATA.usuarios para que aparezca en el CRUD de Usuarios.
 */
export function registerUser(data: RegisterInput): { ok: true; user: SessionUser } | { ok: false; error: string } {
  const nombre = data.nombre.trim();
  const email = data.email.trim();
  if (!nombre || !email || !data.password) return { ok: false, error: 'Completa todos los campos obligatorios' };
  if (data.password.length < 6) return { ok: false, error: 'La contraseña debe tener al menos 6 caracteres' };
  if (findAccount(email)) return { ok: false, error: 'Ese correo ya está registrado' };

  const iniciales =
    nombre
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('') || 'US';

  const nuevo: SessionUser = {
    email,
    password: data.password,
    role: 'motociclista',
    nombre,
    iniciales,
    clienteNombre: nombre,
  };

  const registrados = getRegistered();
  registrados.push(nuevo);
  saveRegistered(registrados);

  // Se refleja también en el store de Usuarios para que el admin lo vea.
  const usuarios = getStore('usuarios');
  const nextId = usuarios.reduce((max, u) => Math.max(max, u.id), 0) + 1;
  usuarios.push({
    id: nextId,
    nombre,
    email,
    rol: 'Motociclista',
    telefono: data.telefono || '',
    estado: 'Activo',
  });
  saveStore('usuarios', usuarios);

  return { ok: true, user: nuevo };
}

/**
 * Cambia la contraseña de una cuenta existente (demo o registrada).
 * Nota: esto es una simulación pensada para la demo en localStorage —
 * no envía ningún correo. Cuando exista el backend en Node + PostgreSQL,
 * este flujo debe reemplazarse por un envío real de token de recuperación.
 */
export function resetPassword(email: string, newPassword: string): boolean {
  if (!findAccount(email)) return false;
  if (newPassword.length < 6) return false;
  setOverride(email, newPassword);
  return true;
}

export function logout(): void {
  localStorage.removeItem(AUTH_KEY);
  window.location.href = 'login.html';
}

/** Bloquea la página si el usuario no está logueado o su rol no tiene acceso. */
export function requireAuth(pageSlug?: string): SessionUser | null {
  const user = getSession();
  if (!user) {
    window.location.href = 'login.html';
    return null;
  }
  const allowed = ROUTE_ACCESS[user.role] || [];
  if (pageSlug && !allowed.includes(pageSlug)) {
    window.location.href = 'dashboard.html?denied=1';
    return null;
  }
  return user;
}

/** Devuelve los permisos finos para (rol, módulo). */
export function getPerms(user: SessionUser | null, moduleKey: string): Permisos {
  if (!user) return { create: false, edit: false, delete: false };
  if (user.role === 'admin') return { create: true, edit: true, delete: true };
  const map = ACTION_PERMS[user.role] || {};
  return map[moduleKey] || { create: false, edit: false, delete: false };
}

/**
 * filterByRole(rows, user, moduleKey)
 *   Devuelve solo las filas que el usuario puede ver según su rol.
 *   - Motociclista: solo registros cuyo "cliente" o "propietario" sea él.
 *   - Taller: solo registros de su propio taller.
 *   - Admin: todo.
 */
export function filterByRole<T extends object>(
  rows: T[],
  user: SessionUser | null,
  moduleKey: StoreName | string
): T[] {
  if (!user || user.role === 'admin') return rows;
  const asRecord = (r: T) => r as unknown as Record<string, unknown>;
  if (user.role === 'motociclista') {
    // Talleres y servicios son catálogo de solo lectura: todo motociclista
    // debe poder verlos y elegir uno, aunque no pueda crear/editar/eliminar
    // (eso ya lo bloquea getPerms, no el filtro de visibilidad).
    if (moduleKey === 'talleres' || moduleKey === 'servicios') return rows;
    const me = user.clienteNombre;
    return rows.filter((r) => asRecord(r)['cliente'] === me || asRecord(r)['propietario'] === me);
  }
  if (user.role === 'taller') {
    const t = user.tallerNombre;
    if (moduleKey === 'talleres') return rows.filter((r) => asRecord(r)['nombre'] === t);
    return rows.filter((r) => asRecord(r)['taller'] === t);
  }
  return rows;
}
