/* ==========================================================================
 * Archivo: src/modelo/usuarioModelo.js
 * Modificado por: Luis Leon
 * Para qué sirve: Gestiona las consultas y operaciones de base de datos para usuarios y técnicos asociados.
 * ========================================================================== */
const { pool } = require('../configuracion/conexionBd');

const columnas = 'id, nombre, documento, correo, telefono, rol, estado, ultimo_ingreso, creado_en, actualizado_en';

const usuarioModelo = {
  async buscarPorCorreo(correo) {
    const [filas] = await pool.execute(`SELECT ${columnas}, clave_hash FROM usuarios WHERE correo = ? LIMIT 1`, [correo]);
    return filas[0] || null;
  },
  async buscarPorId(id) {
    const [filas] = await pool.execute(`SELECT ${columnas} FROM usuarios WHERE id = ?`, [id]);
    return filas[0] || null;
  },
  async listar() {
    const [filas] = await pool.execute(`SELECT ${columnas}, (SELECT COUNT(*) FROM talleres t JOIN tecnicos_taller x ON x.taller_id = t.id WHERE t.usuario_id = usuarios.id) AS cantidad_tecnicos FROM usuarios ORDER BY creado_en DESC`);
    return filas;
  },
  async crear(datos) {
    const [r] = await pool.execute('INSERT INTO usuarios (nombre, documento, correo, telefono, clave_hash, rol, estado) VALUES (?, ?, ?, ?, ?, ?, ?)', [datos.nombre, datos.documento, datos.correo, datos.telefono, datos.claveHash, datos.rol, datos.estado || 'ACTIVO']);
    return this.buscarPorId(r.insertId);
  },
  async actualizar(id, datos) {
    const campos = ['nombre', 'documento', 'correo', 'telefono', 'rol', 'estado'];
    const sets = campos.filter(k => datos[k] !== undefined).map(k => `${k} = ?`);
    const valores = campos.filter(k => datos[k] !== undefined).map(k => datos[k]);
    if (datos.claveHash) { sets.push('clave_hash = ?'); valores.push(datos.claveHash); }
    if (!sets.length) return this.buscarPorId(id);
    valores.push(id);
    await pool.execute(`UPDATE usuarios SET ${sets.join(', ')} WHERE id = ?`, valores);
    return this.buscarPorId(id);
  },
  async eliminar(id) {
    const [r] = await pool.execute('DELETE FROM usuarios WHERE id = ?', [id]);
    return r.affectedRows > 0;
  },
  async registrarIngreso(id) { await pool.execute('UPDATE usuarios SET ultimo_ingreso = CURRENT_TIMESTAMP WHERE id = ?', [id]); }
};

module.exports = usuarioModelo;

