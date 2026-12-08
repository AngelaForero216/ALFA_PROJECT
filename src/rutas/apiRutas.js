const router = require('express').Router();
router.use('/autenticacion', require('./autenticacionRutas'));
router.use('/usuarios', require('./usuariosRutas'));
router.use('/motos', require('./motosRutas'));
router.use('/servicios', require('./serviciosRutas'));
router.get('/salud', (req, res) => res.json({ datos: { estado: 'ok', aplicacion: 'ALFA' } }));
module.exports = router;
