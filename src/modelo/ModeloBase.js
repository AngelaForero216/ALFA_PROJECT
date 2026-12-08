/* ==========================================================================
 * Archivo: src/modelo/ModeloBase.js
 * Modificado por: Angela Forero
 * Para qué sirve: Clase base de modelos con acceso compartido al pool de BD.
 * ========================================================================== */
const { pool } = require('../configuracion/conexionBd');

class ModeloBase {
  constructor(tabla) {
    this.tabla = tabla;
    this.pool = pool;
  }

  async ejecutar(sql, params = []) {
    const [filas] = await this.pool.execute(sql, params);
    return filas;
  }
}

module.exports = ModeloBase;