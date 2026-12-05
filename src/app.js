const path = require('node:path');
const express = require('express');
const { manejadorErrores } = require('./middleware/manejadorErrores');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '32kb' }));
app.use('/api', require('./rutas/apiRutas'));
app.use(express.static(path.resolve(__dirname, '..'), { dotfiles: 'deny', index: 'index.html' }));
app.use((req, res) => res.status(404).json({ error: 'NO_ENCONTRADO', mensaje: 'La ruta solicitada no existe.' }));
app.use(manejadorErrores);

module.exports = app;
