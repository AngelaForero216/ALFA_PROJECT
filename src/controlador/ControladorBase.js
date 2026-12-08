/* ==========================================================================
 * Archivo: src/controlador/ControladorBase.js
 * Modificado por: Angela Forero
 * Para qué sirve: Clase base para estandarizar respuestas JSON y errores.
 * ========================================================================== */
class ControladorBase {
  ok(res, datos, estado = 200) {
    return res.status(estado).json({ datos });
  }
}

module.exports = ControladorBase;