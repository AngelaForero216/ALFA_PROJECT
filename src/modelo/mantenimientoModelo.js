const { pool } = require('../configuracion/conexionBd');

const mantenimientoModelo = {
  async listarPorMoto(motoId, tallerUsuarioId = null) {
    const filtroTaller = tallerUsuarioId === null ? '' : ' AND taller.usuario_id = ?';
    const parametros = tallerUsuarioId === null ? [motoId] : [motoId, tallerUsuarioId];
    const [filas] = await pool.execute(
      `SELECT h.id, h.moto_id, DATE_FORMAT(h.fecha_servicio, '%Y-%m-%d') AS fecha_servicio, h.kilometraje, h.tipo, h.descripcion, h.costo,
              h.proximo_mantenimiento_km, DATE_FORMAT(h.proxima_fecha, '%Y-%m-%d') AS proxima_fecha,
              taller.id AS taller_id, taller.nombre_local AS taller,
              tecnico.id AS tecnico_id, tecnico.nombre AS tecnico, tecnico.especialidad
       FROM mantenimientos_moto AS h
       LEFT JOIN talleres AS taller ON taller.id = h.taller_id
       LEFT JOIN tecnicos_taller AS tecnico ON tecnico.id = h.tecnico_id
       WHERE h.moto_id = ?${filtroTaller}
       ORDER BY h.fecha_servicio DESC, h.id DESC`,
      parametros
    );
    return filas;
  },
  async tallerIdPorUsuario(usuarioId) {
    const [filas] = await pool.execute('SELECT id FROM talleres WHERE usuario_id = ? LIMIT 1', [usuarioId]);
    return filas[0]?.id || null;
  },
  async tecnicoPerteneceATaller(tecnicoId, tallerId) {
    const [filas] = await pool.execute('SELECT id FROM tecnicos_taller WHERE id = ? AND taller_id = ? LIMIT 1', [tecnicoId, tallerId]);
    return filas.length > 0;
  },
  async perteneceAMotoDeTaller(motoId, tallerUsuarioId) {
    const [filas] = await pool.execute(
      `SELECT h.id FROM mantenimientos_moto AS h
       INNER JOIN talleres AS taller ON taller.id = h.taller_id
       WHERE h.moto_id = ? AND taller.usuario_id = ? LIMIT 1`,
      [motoId, tallerUsuarioId]
    );
    return filas.length > 0;
  },
  async crear(datos) {
    const [r] = await pool.execute(
      `INSERT INTO mantenimientos_moto
        (moto_id,taller_id,tecnico_id,fecha_servicio,kilometraje,tipo,descripcion,costo,proximo_mantenimiento_km,proxima_fecha,registrado_por_usuario_id)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      [datos.motoId, datos.tallerId, datos.tecnicoId, datos.fechaServicio, datos.kilometraje, datos.tipo, datos.descripcion, datos.costo, datos.proximoMantenimientoKm, datos.proximaFecha, datos.registradoPor]
    );
    const [filas] = await pool.execute(
      `SELECT h.id, h.moto_id, DATE_FORMAT(h.fecha_servicio, '%Y-%m-%d') AS fecha_servicio, h.kilometraje, h.tipo, h.descripcion, h.costo,
              h.proximo_mantenimiento_km, DATE_FORMAT(h.proxima_fecha, '%Y-%m-%d') AS proxima_fecha,
              taller.nombre_local AS taller, tecnico.nombre AS tecnico, tecnico.especialidad
       FROM mantenimientos_moto AS h
       LEFT JOIN talleres AS taller ON taller.id=h.taller_id
       LEFT JOIN tecnicos_taller AS tecnico ON tecnico.id=h.tecnico_id
       WHERE h.id=?`,
      [r.insertId]
    );
    return filas[0];
  }
};

module.exports = mantenimientoModelo;
