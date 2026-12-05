const router = require('express').Router();
const c = require('../controlador/motosControlador');
const historial = require('../controlador/mantenimientoControlador');
const { verificarToken, permitirRoles } = require('../middleware/autenticacion');

router.use(verificarToken);
router.get('/', c.listar);
router.get('/:id/historial', historial.listar);
router.post('/:id/historial', permitirRoles('ADMINISTRADOR'), historial.crear);
router.get('/:id', c.ver);
router.post('/', permitirRoles('ADMINISTRADOR'), c.crear);
router.put('/:id', permitirRoles('ADMINISTRADOR'), c.actualizar);
router.delete('/:id', permitirRoles('ADMINISTRADOR'), c.eliminar);

module.exports = router;
