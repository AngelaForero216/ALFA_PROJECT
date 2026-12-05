require('dotenv').config();
const { pool } = require('../configuracion/conexionBd');

const eventos = [
  { placa: 'DEMO01', correo: 'alfa.demo.16@example.test', fecha: '2026-04-02', km: 800, tipo: 'CAMBIO_ACEITE', descripcion: 'Cambio de aceite y revisión preventiva de demostración.', costo: 95000, proximoKm: null, proximaFecha: null },
  { placa: 'DEMO01', correo: 'taller@alfa.com', fecha: '2026-09-20', km: 3200, tipo: 'MANTENIMIENTO_GENERAL', descripcion: 'Revisión general de demostración realizada por Taller Demo ALFA.', costo: 110000, proximoKm: 3800, proximaFecha: '2026-10-20' },
  { placa: 'DEMO01', correo: 'alfa.demo.17@example.test', fecha: '2026-08-18', km: 2300, tipo: 'PINCHAZO', descripcion: 'Reparación de pinchazo en rueda trasera para demostración.', costo: 30000, proximoKm: null, proximaFecha: null },
  { placa: 'DEMO01', correo: 'alfa.demo.16@example.test', fecha: '2026-10-12', km: 3800, tipo: 'CAMBIO_PASTILLAS', descripcion: 'Cambio de pastillas y revisión del sistema de frenos.', costo: 160000, proximoKm: 4000, proximaFecha: '2026-11-20' },
  { placa: 'DEMO02', correo: 'alfa.demo.17@example.test', fecha: '2026-05-09', km: 900, tipo: 'CAMBIO_ACEITE', descripcion: 'Cambio de aceite para motocicleta demo.', costo: 85000, proximoKm: null, proximaFecha: null },
  { placa: 'DEMO02', correo: 'alfa.demo.17@example.test', fecha: '2026-10-25', km: 1500, tipo: 'MANTENIMIENTO_GENERAL', descripcion: 'Revisión general de demostración y ajuste de cadena.', costo: 120000, proximoKm: 2000, proximaFecha: '2026-12-15' }
];

async function crearHistorialDemo() {
  const conexion = await pool.getConnection();
  let creados = 0;
  let existentes = 0;
  try {
    await conexion.beginTransaction();
    for (const evento of eventos) {
      const [[moto]] = await conexion.execute('SELECT id, kilometraje FROM motos WHERE placa=? LIMIT 1', [evento.placa]);
      if (!moto || Number(evento.km) > Number(moto.kilometraje)) throw new Error(`La moto ${evento.placa} no existe o su kilometraje no coincide con el historial demo.`);
      const [[local]] = await conexion.execute('SELECT t.id FROM talleres t JOIN usuarios u ON u.id=t.usuario_id WHERE u.correo=? AND u.rol=\'TALLER\' LIMIT 1', [evento.correo]);
      if (!local) throw new Error(`No se encontró el local demo asociado a ${evento.placa}.`);
      const [[tecnico]] = await conexion.execute('SELECT id FROM tecnicos_taller WHERE taller_id=? AND estado=\'ACTIVO\' ORDER BY id LIMIT 1', [local.id]);
      if (!tecnico) throw new Error(`El local de ${evento.placa} no tiene un técnico activo.`);
      const [[actual]] = await conexion.execute('SELECT id FROM mantenimientos_moto WHERE moto_id=? AND fecha_servicio=? AND kilometraje=? AND tipo=? LIMIT 1', [moto.id, evento.fecha, evento.km, evento.tipo]);
      if (actual) { existentes += 1; continue; }
      await conexion.execute(
        `INSERT INTO mantenimientos_moto (moto_id,taller_id,tecnico_id,fecha_servicio,kilometraje,tipo,descripcion,costo,proximo_mantenimiento_km,proxima_fecha)
         VALUES (?,?,?,?,?,?,?,?,?,?)`,
        [moto.id, local.id, tecnico.id, evento.fecha, evento.km, evento.tipo, evento.descripcion, evento.costo, evento.proximoKm, evento.proximaFecha]
      );
      creados += 1;
    }
    await conexion.commit();
    console.log(JSON.stringify({ creados, existentes, motosDemo: 2 }));
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally { conexion.release(); }
}

crearHistorialDemo().catch(error => {
  console.error('No se pudo preparar el historial ficticio:', error.code || error.message);
  process.exitCode = 1;
}).finally(() => pool.end());