export interface Taller {
  id: number;
  nombre: string;
  direccion: string;
  horario: string;
  estado: 'Abierto' | 'Cerrado';
  capacidad: number;
}
