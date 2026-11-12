export interface Mantenimiento {
  id: number;
  moto: string;
  cliente: string;
  taller: string;
  etapa: 'Recepción' | 'Diagnóstico' | 'Orden de trabajo' | 'Servicios realizados' | 'Entrega';
  mecanico: string;
  fecha: string;
  estado: 'Pendiente' | 'Aprobado' | 'En proceso' | 'Finalizado';
}
