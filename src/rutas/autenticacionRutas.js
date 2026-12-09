const router = require('express').Router();
const c = require('../controlador/autenticacionControlador');

router.post('/login', c.ingresar);
router.post('/registro', c.registrarMotero);
router.post('/recuperar', c.solicitarRecuperacion);
router.post('/restablecer', c.restablecerClave);

module.exports = router;
