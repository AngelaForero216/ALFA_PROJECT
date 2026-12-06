/* ==========================================================================
 * Archivo: src/modelo/motoModelo.js
 * Modificado por: Angela Forero
 * Para qué sirve: Gestiona las consultas, datos e historial de motocicletas en el modelo de datos.
 * ========================================================================== */
const { pool } = require('../configuracion/conexionBd');

const columnas = 'm.id, m.usuario_id, u.nombre AS propietario, m.placa, m.marca, m.modelo, m.anio, m.color, m.cilindraje_cc, m.serial_chasis, m.soat_hasta, m.tecnomecanica_hasta, m.kilometraje, m.estado, m.creado_en, m.actualizado_en';

const motoModelo = {
  async listar({ usuarioId, propio, tallerUsuarioId }) {
    const filtro = propio
      ? ' WHERE m.usuario_id = ?'
      : tallerUsuarioId
        ? ' WHERE EXISTS (SELECT 1 FROM mantenimientos_moto h INNER JOIN talleres t ON t.id = h.taller_id WHERE h.moto_id = m.id AND t.usuario_id = ?)'
        : '';
    const parametros = propio ? [usuarioId] : tallerUsuarioId ? [tallerUsuarioId] : [];
    const [filas] = await pool.execute(`SELECT ${columnas} FROM motos m JOIN usuarios u ON u.id = m.usuario_id${filtro} ORDER BY m.placa`, parametros);
    return filas;
  },
  async buscarPorId(id) {
    const [filas] = await pool.execute(`SELECT ${columnas} FROM motos m JOIN usuarios u ON u.id = m.usuario_id WHERE m.id = ?`, [id]);
    return filas[0] || null;
  },
  async crear(d) {
    const [r] = await pool.execute('INSERT INTO motos (usuario_id, placa, marca, modelo, anio, color, cilindraje_cc, serial_chasis, soat_hasta, tecnomecanica_hasta, kilometraje, estado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [d.usuarioId, d.placa, d.marca, d.modelo, d.anio, d.color, d.cilindrajeCc, d.serialChasis, d.soatHasta, d.tecnomecanicaHasta, d.kilometraje, d.estado]);
    return this.buscarPorId(r.insertId);
  },
  async actualizar(id, d) {
    const campos = { usuarioId: 'usuario_id', placa: 'placa', marca: 'marca', modelo: 'modelo', anio: 'anio', color: 'color', cilindrajeCc: 'cilindraje_cc', serialChasis: 'serial_chasis', soatHasta: 'soat_hasta', tecnomecanicaHasta: 'tecnomecanica_hasta', kilometraje: 'kilometraje', estado: 'estado' };
    const entradas = Object.entries(campos).filter(([k]) => d[k] !== undefined);
    if (entradas.length) {
      await pool.execute(`UPDATE motos SET ${entradas.map(([, c]) => `${c} = ?`).join(', ')} WHERE id = ?`, [...entradas.map(([k]) => d[k]), id]);
    }
    return this.buscarPorId(id);
  },
  async eliminar(id) {
    const [r] = await pool.execute('DELETE FROM motos WHERE id = ?', [id]);
    return r.affectedRows > 0;
  }
};

module.exports = motoModelo;

