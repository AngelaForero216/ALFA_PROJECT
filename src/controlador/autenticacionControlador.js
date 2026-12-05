const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const usuarioModelo = require('../modelo/usuarioModelo');
const tallerModelo = require('../modelo/tallerModelo');
const { error } = require('../servicio/excepciones');
const { texto, correo } = require('../servicio/validadores');

function vistaPublica(u) {
  return { id: u.id, nombre: u.nombre, documento: u.documento, correo: u.correo, telefono: u.telefono, rol: u.rol, estado: u.estado };
}

const autenticacionControlador = {
  async ingresar(req, res, next) {
    try {
      const email = correo(req.body.correo);
      const clave = texto(req.body.clave, 'La contraseña', 120);
      const usuario = await usuarioModelo.buscarPorCorreo(email);
      if (!usuario || usuario.estado !== 'ACTIVO' || !(await bcrypt.compare(clave, usuario.clave_hash))) {
        throw error.noAutorizado('Correo o contraseña incorrectos.');
      }
      await usuarioModelo.registrarIngreso(usuario.id);
      const token = jwt.sign({ rol: usuario.rol, nombre: usuario.nombre }, process.env.JWT_SECRET, {
        subject: String(usuario.id),
        expiresIn: process.env.JWT_EXPIRES_IN || '8h'
      });
      res.json({ datos: { usuario: vistaPublica(usuario), token } });
    } catch (e) { next(e); }
  },
  async registrarMotero(req, res, next) {
    try {
      const tipoCuentaRaw = String(req.body.tipoCuenta || req.body.rol || 'MOTERO').toUpperCase();
      const rol = tipoCuentaRaw === 'TALLER' ? 'TALLER' : 'MOTERO';
      const nombre = texto(req.body.nombre, 'El nombre', 120);
      const documento = texto(req.body.documento, 'El documento', 30);
      const email = correo(req.body.correo);
      const telefono = texto(req.body.telefono, 'El teléfono', 30, false);
      const clave = texto(req.body.clave, 'La contraseña', 120);
      if (clave.length < 10) {
        throw error.datos('La contraseña debe tener al menos 10 caracteres.');
      }

      let datosTaller = null;
      if (rol === 'TALLER') {
        const nombreLocal = texto(req.body.nombreLocal, 'El nombre del taller o centro', 120);
        const tipoTaller = texto(req.body.tipoTaller || 'MANTENIMIENTO', 'El tipo de taller', 60);
        const direccion = texto(req.body.direccion, 'La dirección', 180, false);
        const telefonoLocal = texto(req.body.telefonoLocal || telefono, 'El teléfono del local', 30, false);
        datosTaller = { nombreLocal, tipoTaller, direccion, telefono: telefonoLocal };
      }

      const claveHash = await bcrypt.hash(clave, Number(process.env.BCRYPT_ROUNDS || 12));
      const usuario = await usuarioModelo.crear({ nombre, documento, correo: email, telefono, claveHash, rol });

      let taller = null;
      if (rol === 'TALLER' && datosTaller) {
        taller = await tallerModelo.crear({ usuarioId: usuario.id, ...datosTaller });
      }

      res.status(201).json({ datos: { usuario: vistaPublica(usuario), taller } });
    } catch (e) { next(e); }
  }
};

module.exports = autenticacionControlador;