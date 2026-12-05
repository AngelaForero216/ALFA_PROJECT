const router = require('express').Router();
const c = require('../controlador/autenticacionControlador');

router.post('/login', c.ingresar);
router.post('/registro', c.registrarMotero);

module.exports = router;
