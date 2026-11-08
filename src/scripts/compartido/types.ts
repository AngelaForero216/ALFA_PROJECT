/**
 * Tipos compartidos por los módulos del panel ALFA.
 * Reflejan las tablas de la base de datos PostgreSQL del proyecto
 * (ver /postgresql en la raíz del repositorio).
 */

export type Rol = 'admin' | 'motociclista' | 'taller';

export interface Usuario {
  id: number;
  nombre: string;
  email: string;
  rol: 'Administrador' | 'Motociclista' | 'Mecánico' | 'Taller';
  telefono: string;
  estado: 'Activo' | 'Inactivo';
}

export interface Motocicleta {
  id: number;
  placa: string;
  marca: string;
  modelo: string;
  anio: number;
  color: string;
  kilometraje: number;
  propietario: string;
  /** Taller donde se atiende habitualmente esta moto (nombre del taller). */
  taller: string;
}

export interface Taller {
  id: number;
  nombre: string;
  direccion: string;
  horario: string;
  estado: 'Abierto' | 'Cerrado';
  capacidad: number;
}

export interface Servicio {
  id: number;
  nombre: string;
  descripcion: string;
  costo: number;
  duracion: string;
  taller: string;
}

export interface Mantenimiento {
  id: number;
  moto: string;
  cliente: string;
  taller: string;
  etapa: 'Recepción' | 'Diagnóstico' | 'Orden de trabajo' | 'Servicios realizados' | 'Entrega';
  fecha: string;
  mecanico: string;
  estado: 'Pendiente' | 'Aprobado' | 'En proceso' | 'Finalizado';
}

export interface Cita {
  id: number;
  cliente: string;
  servicio: string;
  fecha: string;
  taller: string;
  estado: 'Pendiente' | 'Confirmada' | 'Finalizada' | 'Cancelada';
}

export interface Cotizacion {
  id: number;
  cliente: string;
  taller: string;
  servicio: string;
  total: number;
  estado: 'Pendiente' | 'Aceptada' | 'Rechazada';
}

export interface Pago {
  id: number;
  cliente: string;
  taller: string;
  monto: number;
  metodo: 'Efectivo' | 'Tarjeta' | 'Nequi' | 'Daviplata' | 'Transferencia';
  fecha: string;
  estado: 'Pendiente' | 'Parcial' | 'Pagado';
}

/** Mapa nombre de store -> tipo de fila. Usado por getStore/saveStore. */
export interface AlfaStores {
  usuarios: Usuario[];
  motocicletas: Motocicleta[];
  talleres: Taller[];
  servicios: Servicio[];
  mantenimientos: Mantenimiento[];
  citas: Cita[];
  cotizaciones: Cotizacion[];
  pagos: Pago[];
}

export type StoreName = keyof AlfaStores;

/** Usuario autenticado (sesión activa en localStorage). */
export interface SessionUser {
  email: string;
  password: string;
  role: Rol;
  nombre: string;
  iniciales: string;
  clienteNombre?: string;
  tallerNombre?: string;
}

export interface Permisos {
  create: boolean;
  edit: boolean;
  delete: boolean;
}

/** Contexto devuelto por mountDashboard: sesión activa + contenedor <main>. */
export interface DashboardContext {
  user: SessionUser;
  main: HTMLElement;
}

export interface MountDashboardOptions {
  slug: string;
  title: string;
  subtitle?: string;
}
