export type Rol = 'admin' | 'motociclista' | 'taller';

export interface Usuario {
  id: number;
  nombre: string;
  email: string;
  rol: 'Administrador' | 'Motociclista' | 'Mecánico' | 'Taller';
  telefono: string;
  estado: 'Activo' | 'Inactivo';
}

export interface SessionUser {
  email: string;
  password: string;
  role: Rol;
  nombre: string;
  iniciales: string;
  clienteNombre?: string;
  tallerNombre?: string;
}
