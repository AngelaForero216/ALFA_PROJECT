/* ==========================================================================
 * Archivo: src/rutas/serviciosRutas.js
 * Modificado por: Angela Forero
 * Para qué sirve: Rutas REST protegidas con JWT para Gestión de Servicios.
 * ========================================================================== */
const router = require('express').Router();
const c = require('../controlador/ServicioControlador');
const { verificarToken, permitirRoles } = require('../middleware/autenticacion');

router.use(verificarToken);
router.get('/talleres', c.talleres);
router.get('/', c.listar);
router.post('/', permitirRoles('ADMINISTRADOR', 'MOTERO', 'TALLER'), c.crear);
router.put('/:id', permitirRoles('ADMINISTRADOR', 'MOTERO', 'TALLER'), c.actualizar);
router.delete('/:id', permitirRoles('ADMINISTRADOR', 'MOTERO'), c.eliminar);

module.exports = router;