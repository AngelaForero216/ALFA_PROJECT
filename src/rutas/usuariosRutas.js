/* ==========================================================================
 * Archivo: src/rutas/usuariosRutas.js
 * Modificado por: Luis Leon
 * Para qué sirve: Define las rutas REST y permisos de acceso del módulo de Gestión de Usuarios.
 * ========================================================================== */
const router = require('express').Router();
const c = require('../controlador/usuariosControlador');
const { verificarToken, permitirRoles } = require('../middleware/autenticacion');

router.use(verificarToken, permitirRoles('ADMINISTRADOR'));
/* Modificado por: Luis Leon | Para qué sirve: Ruta GET '/' del módulo de Gestión de Usuarios. */
router.get('/', c.listar);
/* Modificado por: Luis Leon | Para qué sirve: Ruta GET '/:id/tecnicos' del módulo de Gestión de Usuarios. */
router.get('/:id/tecnicos', c.listarTecnicos);
/* Modificado por: Luis Leon | Para qué sirve: Ruta GET '/:id' del módulo de Gestión de Usuarios. */
router.get('/:id', c.ver);
/* Modificado por: Luis Leon | Para qué sirve: Ruta POST '/' del módulo de Gestión de Usuarios. */
router.post('/', c.crear);
/* Modificado por: Luis Leon | Para qué sirve: Ruta PUT '/:id' del módulo de Gestión de Usuarios. */
router.put('/:id', c.actualizar);
/* Modificado por: Luis Leon | Para qué sirve: Ruta DELETE '/:id' del módulo de Gestión de Usuarios. */
router.delete('/:id', c.eliminar);

module.exports = router;

