/* ==========================================================================
 * Archivo: src/rutas/motosRutas.js
 * Modificado por: Angela Forero
 * Para qué sirve: Define las rutas REST y permisos del módulo de Gestión de Motos.
 * ========================================================================== */
const router = require('express').Router();
const c = require('../controlador/motosControlador');
const historial = require('../controlador/mantenimientoControlador');
const { verificarToken, permitirRoles } = require('../middleware/autenticacion');

router.use(verificarToken);
/* Modificado por: Angela Forero | Para qué sirve: Ruta GET '/' del módulo de Gestión de Motos. */
router.get('/', c.listar);
/* Modificado por: Angela Forero | Para qué sirve: Ruta GET '/:id/historial' del módulo de Gestión de Motos. */
router.get('/:id/historial', historial.listar);
/* Modificado por: Angela Forero | Para qué sirve: Ruta POST '/:id/historial' del módulo de Gestión de Motos. */
router.post('/:id/historial', permitirRoles('ADMINISTRADOR'), historial.crear);
/* Modificado por: Angela Forero | Para qué sirve: Ruta GET '/:id' del módulo de Gestión de Motos. */
router.get('/:id', c.ver);
/* Modificado por: Angela Forero | Para qué sirve: Ruta POST '/' del módulo de Gestión de Motos. */
router.post('/', permitirRoles('ADMINISTRADOR', 'MOTERO'), c.crear);
/* Modificado por: Angela Forero | Para qué sirve: Ruta PUT '/:id' del módulo de Gestión de Motos. */
router.put('/:id', permitirRoles('ADMINISTRADOR', 'MOTERO'), c.actualizar);
/* Modificado por: Angela Forero | Para qué sirve: Ruta DELETE '/:id' del módulo de Gestión de Motos. */
router.delete('/:id', permitirRoles('ADMINISTRADOR', 'MOTERO'), c.eliminar);

module.exports = router;

