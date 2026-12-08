/* ==========================================================================
 * Archivo: src/modelo/ServicioModelo.js
 * Modificado por: Angela Forero
 * Para qué sirve: CRUD de servicios/mantenimientos usando POO y herencia.
 * ========================================================================== */
const ModeloBase = require('./ModeloBase');

class ServicioModelo extends ModeloBase {
  constructor() {
    super('mantenimientos_moto');
  }

  async listar({ rol, usuarioId }) {
    let filtro = '';
    const params = [];
    if (rol === 'MOTERO') {
      filtro = 'WHERE m.usuario_id = ?';
      params.push(usuarioId);
    } else if (rol === 'TALLER') {
      filtro = 'WHERE t.usuario_id = ?';
      params.push(usuarioId);
    }

    return this.ejecutar(
      `SELECT s.id, s.moto_id, m.placa, CONCAT(m.marca, ' ', m.modelo) AS moto,
              u.nombre AS motero,
              DATE_FORMAT(s.fecha_servicio, '%Y-%m-%d') AS fecha_servicio,
              s.kilometraje, s.tipo, s.descripcion, s.costo,
              s.proximo_mantenimiento_km,
              DATE_FORMAT(s.proxima_fecha, '%Y-%m-%d') AS proxima_fecha,
              t.id AS taller_id, t.nombre_local AS taller,
              tec.id AS tecnico_id, tec.nombre AS tecnico
       FROM ${this.tabla} s
       INNER JOIN motos m ON m.id = s.moto_id
       INNER JOIN usuarios u ON u.id = m.usuario_id
       LEFT JOIN talleres t ON t.id = s.taller_id
       LEFT JOIN tecnicos_taller tec ON tec.id = s.tecnico_id
       ${filtro}
       ORDER BY s.fecha_servicio DESC, s.id DESC`,
      params
    );
  }

  async buscarPorId(id) {
    const filas = await this.ejecutar(
      `SELECT s.*, m.usuario_id AS moto_usuario_id, t.usuario_id AS taller_usuario_id
       FROM ${this.tabla} s
       INNER JOIN motos m ON m.id = s.moto_id
       LEFT JOIN talleres t ON t.id = s.taller_id
       WHERE s.id = ? LIMIT 1`,
      [id]
    );
    return filas[0] || null;
  }

  async crear(datos) {
    const res = await this.ejecutar(
      `INSERT INTO ${this.tabla}
        (moto_id, taller_id, tecnico_id, fecha_servicio, kilometraje, tipo, descripcion, costo, proximo_mantenimiento_km, proxima_fecha, registrado_por_usuario_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        datos.motoId, datos.tallerId, datos.tecnicoId, datos.fechaServicio,
        datos.kilometraje, datos.tipo, datos.descripcion, datos.costo,
        datos.proximoMantenimientoKm, datos.proximaFecha, datos.registradoPor
      ]
    );
    return this.buscarPorId(res.insertId);
  }

  async actualizar(id, datos) {
    const res = await this.ejecutar(
      `UPDATE ${this.tabla}
       SET taller_id = ?, tecnico_id = ?, fecha_servicio = ?, kilometraje = ?,
           tipo = ?, descripcion = ?, costo = ?, proximo_mantenimiento_km = ?, proxima_fecha = ?
       WHERE id = ?`,
      [
        datos.tallerId, datos.tecnicoId, datos.fechaServicio, datos.kilometraje,
        datos.tipo, datos.descripcion, datos.costo, datos.proximoMantenimientoKm,
        datos.proximaFecha, id
      ]
    );
    return res.affectedRows > 0 ? this.buscarPorId(id) : null;
  }

  async eliminar(id) {
    const res = await this.ejecutar(`DELETE FROM ${this.tabla} WHERE id = ?`, [id]);
    return res.affectedRows > 0;
  }

  async listarTalleresActivos() {
    return this.ejecutar(
      `SELECT t.id, t.usuario_id, t.nombre_local, t.tipo_taller
       FROM talleres t
       INNER JOIN usuarios u ON u.id = t.usuario_id
       WHERE t.estado = 'ACTIVO' AND u.estado = 'ACTIVO'
       ORDER BY t.nombre_local`
    );
  }
}

module.exports = new ServicioModelo();