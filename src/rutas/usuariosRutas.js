const router = require('express').Router();
const c = require('../controlador/usuariosControlador');
const { verificarToken, permitirRoles } = require('../middleware/autenticacion');

router.use(verificarToken, permitirRoles('ADMINISTRADOR'));
router.get('/', c.listar);
router.get('/:id/tecnicos', c.listarTecnicos);
router.get('/:id', c.ver);
router.post('/', c.crear);
router.put('/:id', c.actualizar);
router.delete('/:id', c.eliminar);

module.exports = router;
