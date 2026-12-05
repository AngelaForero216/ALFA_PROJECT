const pool = require('../configuracion/conexionBd');

async function buscarPorCorreo(email) {
  const [rows] = await pool.execute(
    'SELECT * FROM usuarios WHERE LOWER(correo) = LOWER(?) LIMIT 1',
    [email]
  );
  return rows[0] || null;
}

async function crear({ nombre, documento, correo, telefono, claveHash, rol }) {
  const [result] = await pool.execute(
    `INSERT INTO usuarios (nombre, documento, correo, telefono, clave_hash, rol, estado)
     VALUES (?, ?, ?, ?, ?, ?, 'ACTIVO')`,
    [nombre, documento || null, correo, telefono || null, claveHash, rol || 'MOTOCICLISTA']
  );
  return { id: result.insertId, nombre, correo, rol };
}

async function actualizarClavePorId(id, claveHash) {
  const [result] = await pool.execute(
    'UPDATE usuarios SET clave_hash = ? WHERE id = ?',
    [claveHash, id]
  );
  return result.affectedRows > 0;
}

module.exports = {
  buscarPorCorreo,
  crear,
  actualizarClavePorId,
};
