const { pool } = require('../configuracion/conexionBd');

const tecnicoModelo = {
  async listarPorUsuarioTaller(usuarioId) {
    const [filas] = await pool.execute(
      `SELECT tecnico.id, tecnico.nombre, tecnico.especialidad, tecnico.estado
       FROM tecnicos_taller AS tecnico
       INNER JOIN talleres AS taller ON taller.id = tecnico.taller_id
       WHERE taller.usuario_id = ?
       ORDER BY tecnico.nombre`,
      [usuarioId]
    );
    return filas;
  }
};

module.exports = tecnicoModelo;
