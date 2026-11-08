import type { AlfaStores, StoreName } from './types';

/* =========================================================
   ALFA — Datos mock (simulan la base PostgreSQL mientras no
   está conectado el backend). Cada arreglo se persiste en
   localStorage para que el CRUD funcione entre páginas.
   ========================================================= */

export const ALFA_DATA: AlfaStores = {
  usuarios: [
    { id: 1, nombre: 'Carlos Ramírez', email: 'admin@alfa.com', rol: 'Administrador', telefono: '300 111 2233', estado: 'Activo' },
    { id: 2, nombre: 'Laura Pérez', email: 'laura@alfa.co', rol: 'Mecánico', telefono: '301 222 3344', estado: 'Activo' },
    { id: 3, nombre: 'Andrés Gómez', email: 'cliente@alfa.com', rol: 'Motociclista', telefono: '302 333 4455', estado: 'Activo' },
    { id: 4, nombre: 'María López', email: 'maria@alfa.co', rol: 'Motociclista', telefono: '303 444 5566', estado: 'Inactivo' },
    { id: 5, nombre: 'Jorge Restrepo', email: 'jorge@alfa.co', rol: 'Mecánico', telefono: '304 555 6677', estado: 'Activo' },
    { id: 6, nombre: 'Sofía Vargas', email: 'sofia@alfa.co', rol: 'Motociclista', telefono: '305 666 7788', estado: 'Activo' },
    { id: 7, nombre: 'ALFA Centro', email: 'taller@alfa.com', rol: 'Taller', telefono: '601 555 7788', estado: 'Activo' },
  ],
  motocicletas: [
    { id: 1, placa: 'ABC12D', marca: 'Yamaha', modelo: 'MT-03', anio: 2022, color: 'Rojo', kilometraje: 14500, propietario: 'Andrés Gómez', taller: 'ALFA Centro' },
    { id: 2, placa: 'XYZ98E', marca: 'Honda', modelo: 'CB 190R', anio: 2021, color: 'Negro', kilometraje: 22300, propietario: 'María López', taller: 'ALFA Norte' },
    { id: 3, placa: 'MNO45F', marca: 'Suzuki', modelo: 'Gixxer 250', anio: 2023, color: 'Azul', kilometraje: 8200, propietario: 'Sofía Vargas', taller: 'ALFA Sur' },
    { id: 4, placa: 'PQR67G', marca: 'Kawasaki', modelo: 'Ninja 400', anio: 2020, color: 'Verde', kilometraje: 35200, propietario: 'Carlos Ramírez', taller: 'ALFA Centro' },
    { id: 5, placa: 'JKL34H', marca: 'Bajaj', modelo: 'Dominar 400', anio: 2022, color: 'Gris', kilometraje: 12100, propietario: 'Laura Pérez', taller: 'ALFA Norte' },
    { id: 6, placa: 'RST89K', marca: 'Yamaha', modelo: 'FZ 2.0', anio: 2024, color: 'Negro', kilometraje: 3500, propietario: 'Andrés Gómez', taller: 'ALFA Centro' },
  ],
  talleres: [
    { id: 1, nombre: 'ALFA Centro', direccion: 'Cra. 45 #12-34, Bogotá', horario: 'L–S 7:00–18:00', estado: 'Abierto', capacidad: 12 },
    { id: 2, nombre: 'ALFA Norte', direccion: 'Cl. 116 #21-50, Bogotá', horario: 'L–S 8:00–19:00', estado: 'Abierto', capacidad: 8 },
    { id: 3, nombre: 'ALFA Sur', direccion: 'Av. 1 May #34-12, Bogotá', horario: 'L–V 8:00–17:00', estado: 'Cerrado', capacidad: 6 },
  ],
  servicios: [
    { id: 1, nombre: 'Cambio de aceite', descripcion: 'Aceite sintético premium + filtro', costo: 95000, duracion: '45 min', taller: 'ALFA Centro' },
    { id: 2, nombre: 'Diagnóstico computarizado', descripcion: 'Escaneo ECU completo', costo: 60000, duracion: '30 min', taller: 'ALFA Norte' },
    { id: 3, nombre: 'Reparación de motor', descripcion: 'Mano de obra + repuestos', costo: 850000, duracion: '2 días', taller: 'ALFA Centro' },
    { id: 4, nombre: 'Cambio de frenos', descripcion: 'Pastillas y discos delanteros/traseros', costo: 220000, duracion: '1 h 30 min', taller: 'ALFA Sur' },
    { id: 5, nombre: 'Suspensión', descripcion: 'Ajuste y cambio de retenedores', costo: 180000, duracion: '1 h', taller: 'ALFA Norte' },
    { id: 6, nombre: 'Electricidad', descripcion: 'Revisión integral del sistema eléctrico', costo: 110000, duracion: '1 h', taller: 'ALFA Centro' },
  ],
  mantenimientos: [
    { id: 1001, moto: 'ABC12D', cliente: 'Andrés Gómez', taller: 'ALFA Centro', etapa: 'Diagnóstico', fecha: '2026-06-22', mecanico: 'Laura Pérez', estado: 'En proceso' },
    { id: 1002, moto: 'XYZ98E', cliente: 'María López', taller: 'ALFA Norte', etapa: 'Orden de trabajo', fecha: '2026-06-23', mecanico: 'Jorge Restrepo', estado: 'Aprobado' },
    { id: 1003, moto: 'MNO45F', cliente: 'Sofía Vargas', taller: 'ALFA Sur', etapa: 'Servicios realizados', fecha: '2026-06-20', mecanico: 'Laura Pérez', estado: 'Finalizado' },
    { id: 1004, moto: 'PQR67G', cliente: 'Carlos Ramírez', taller: 'ALFA Centro', etapa: 'Recepción', fecha: '2026-06-26', mecanico: '—', estado: 'Pendiente' },
    { id: 1005, moto: 'RST89K', cliente: 'Andrés Gómez', taller: 'ALFA Centro', etapa: 'Servicios realizados', fecha: '2026-05-30', mecanico: 'Laura Pérez', estado: 'Finalizado' },
  ],
  citas: [
    { id: 1, cliente: 'Andrés Gómez', servicio: 'Cambio de aceite', fecha: '2026-06-29 10:00', taller: 'ALFA Centro', estado: 'Confirmada' },
    { id: 2, cliente: 'María López', servicio: 'Diagnóstico', fecha: '2026-06-30 14:30', taller: 'ALFA Norte', estado: 'Pendiente' },
    { id: 3, cliente: 'Sofía Vargas', servicio: 'Frenos', fecha: '2026-07-01 09:00', taller: 'ALFA Sur', estado: 'Confirmada' },
    { id: 4, cliente: 'Carlos Ramírez', servicio: 'Motor', fecha: '2026-06-28 11:00', taller: 'ALFA Centro', estado: 'Finalizada' },
    { id: 5, cliente: 'Laura Pérez', servicio: 'Electricidad', fecha: '2026-06-25 15:00', taller: 'ALFA Centro', estado: 'Cancelada' },
    { id: 6, cliente: 'Andrés Gómez', servicio: 'Frenos', fecha: '2026-07-05 16:00', taller: 'ALFA Centro', estado: 'Pendiente' },
  ],
  cotizaciones: [
    { id: 5001, cliente: 'Andrés Gómez', taller: 'ALFA Centro', servicio: 'Cambio de aceite + Frenos', total: 315000, estado: 'Aceptada' },
    { id: 5002, cliente: 'María López', taller: 'ALFA Norte', servicio: 'Diagnóstico + Motor', total: 910000, estado: 'Pendiente' },
    { id: 5003, cliente: 'Sofía Vargas', taller: 'ALFA Sur', servicio: 'Suspensión', total: 180000, estado: 'Rechazada' },
    { id: 5004, cliente: 'Carlos Ramírez', taller: 'ALFA Centro', servicio: 'Electricidad', total: 110000, estado: 'Aceptada' },
    { id: 5005, cliente: 'Andrés Gómez', taller: 'ALFA Centro', servicio: 'Suspensión', total: 180000, estado: 'Pendiente' },
  ],
  pagos: [
    { id: 9001, cliente: 'Andrés Gómez', taller: 'ALFA Centro', monto: 315000, metodo: 'Tarjeta', fecha: '2026-06-22', estado: 'Pagado' },
    { id: 9002, cliente: 'Carlos Ramírez', taller: 'ALFA Centro', monto: 110000, metodo: 'Nequi', fecha: '2026-06-23', estado: 'Pagado' },
    { id: 9003, cliente: 'María López', taller: 'ALFA Norte', monto: 455000, metodo: 'Transferencia', fecha: '2026-06-24', estado: 'Parcial' },
    { id: 9004, cliente: 'Sofía Vargas', taller: 'ALFA Sur', monto: 95000, metodo: 'Efectivo', fecha: '2026-06-25', estado: 'Pagado' },
    { id: 9005, cliente: 'Jorge Restrepo', taller: 'ALFA Centro', monto: 220000, metodo: 'Daviplata', fecha: '2026-06-26', estado: 'Pendiente' },
  ],
};

/** Kilometraje a partir del cual se dispara una alerta preventiva. */
export const ALERTA_KM = 10000;

/**
 * getStore(name): regresa el arreglo persistido en localStorage,
 * o lo inicializa con los datos por defecto la primera vez.
 */
export function getStore<K extends StoreName>(name: K): AlfaStores[K] {
  const key = 'alfa.' + name;
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as AlfaStores[K];
  } catch {
    /* ignore */
  }
  const initial = JSON.parse(JSON.stringify(ALFA_DATA[name])) as AlfaStores[K];
  saveStore(name, initial);
  return initial;
}

export function saveStore<K extends StoreName>(name: K, rows: AlfaStores[K]): void {
  try {
    localStorage.setItem('alfa.' + name, JSON.stringify(rows));
  } catch {
    /* ignore */
  }
}

export function resetStore<K extends StoreName>(name: K): void {
  saveStore(name, JSON.parse(JSON.stringify(ALFA_DATA[name])) as AlfaStores[K]);
}
