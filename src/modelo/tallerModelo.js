const { pool } = require('../configuracion/conexionBd');

const tallerModelo = {
  async buscarPorUsuarioId(usuarioId) {
    const [filas] = await pool.execute(
      'SELECT id, usuario_id, nombre_local, tipo_taller, direccion, telefono, estado FROM talleres WHERE usuario_id = ? LIMIT 1',
      [usuarioId]
    );
    return filas[0] || null;
  },
  async crear({ usuarioId, nombreLocal, tipoTaller, direccion, telefono, estado = 'ACTIVO' }) {
    const [r] = await pool.execute(
      'INSERT INTO talleres (usuario_id, nombre_local, tipo_taller, direccion, telefono, estado) VALUES (?, ?, ?, ?, ?, ?)',
      [usuarioId, nombreLocal, tipoTaller || 'MANTENIMIENTO', direccion || null, telefono || null, estado]
    );
    const [filas] = await pool.execute(
      'SELECT id, usuario_id, nombre_local, tipo_taller, direccion, telefono, estado FROM talleres WHERE id = ?',
      [r.insertId]
    );
    return filas[0] || null;
  }
};

module.exports = tallerModelo;