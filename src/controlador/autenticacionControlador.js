const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const usuarioModelo = require('../modelo/usuarioModelo');
const tallerModelo = require('../modelo/tallerModelo');
const { error } = require('../servicio/excepciones');
const { texto, correo } = require('../servicio/validadores');

function vistaPublica(u) {
  return { id: u.id, nombre: u.nombre, documento: u.documento, correo: u.correo, telefono: u.telefono, rol: u.rol, estado: u.estado };
}

async function crearTransportadorCorreo() {
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    });
  }
  const cuentaPrueba = await nodemailer.createTestAccount();
  return nodemailer.createTransport({
    host: cuentaPrueba.smtp.host,
    port: cuentaPrueba.smtp.port,
    secure: cuentaPrueba.smtp.secure,
    auth: { user: cuentaPrueba.user, pass: cuentaPrueba.pass }
  });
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
  },

  async solicitarRecuperacion(req, res, next) {
    try {
      const email = correo(req.body.correo);
      const usuario = await usuarioModelo.buscarPorCorreo(email);
      if (!usuario || usuario.estado !== 'ACTIVO') {
        return res.json({ datos: { enviado: true, mensaje: 'Si el correo está registrado, recibirás un enlace de recuperación.' } });
      }

      const secretoUnico = `${process.env.JWT_SECRET}:${usuario.clave_hash}`;
      const token = jwt.sign({ tipo: 'recuperacion', correo: usuario.correo }, secretoUnico, {
        subject: String(usuario.id),
        expiresIn: '15m'
      });

      const baseUrl = `${req.protocol}://${req.get('host')}`;
      const enlace = `${baseUrl}/?resetToken=${encodeURIComponent(token)}`;
      const transportador = await crearTransportadorCorreo();
      const info = await transportador.sendMail({
        from: '"ALFA Project" <no-reply@alfaproject.local>',
        to: usuario.correo,
        subject: 'Recuperación de contraseña - ALFA Project',
        html: `
          <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:20px;background:#111827;color:#f3f4f6;border-radius:8px;">
            <h2 style="color:#ebc165;">Recuperar contraseña en ALFA</h2>
            <p>Hola <strong>${usuario.nombre}</strong>,</p>
            <p>Recibimos una solicitud para restablecer tu contraseña. Este enlace vence en <strong>15 minutos</strong>:</p>
            <p style="margin:24px 0;">
              <a href="${enlace}" style="background:#ebc165;color:#111827;padding:12px 20px;text-decoration:none;border-radius:6px;font-weight:bold;">Restablecer contraseña</a>
            </p>
            <p style="font-size:12px;color:#9ca3af;">Si no solicitaste este cambio, ignora este correo.</p>
          </div>
        `
      });

      const vistaPreviaCorreo = nodemailer.getTestMessageUrl(info) || null;
      if (vistaPreviaCorreo) console.log('[ALFA Correo Ethereal]:', vistaPreviaCorreo);

      res.json({
        datos: {
          enviado: true,
          mensaje: 'Correo de recuperación enviado correctamente.',
          vistaPreviaCorreo
        }
      });
    } catch (e) { next(e); }
  },

  async restablecerClave(req, res, next) {
    try {
      const token = texto(req.body.token, 'El token de recuperación', 1000);
      const nuevaClave = texto(req.body.nuevaClave, 'La nueva contraseña', 120);
      if (nuevaClave.length < 10) {
        throw error.datos('La nueva contraseña debe tener al menos 10 caracteres.');
      }

      const decodificado = jwt.decode(token);
      if (!decodificado || !decodificado.sub || decodificado.tipo !== 'recuperacion') {
        throw error.noAutorizado('El enlace de recuperación no es válido.');
      }

      const usuarioBasico = await usuarioModelo.buscarPorId(Number(decodificado.sub));
      if (!usuarioBasico) throw error.noAutorizado('El enlace de recuperación no es válido.');
      const usuario = await usuarioModelo.buscarPorCorreo(usuarioBasico.correo);
      if (!usuario || usuario.estado !== 'ACTIVO') {
        throw error.noAutorizado('El enlace de recuperación no es válido.');
      }

      try {
        jwt.verify(token, `${process.env.JWT_SECRET}:${usuario.clave_hash}`);
      } catch {
        throw error.noAutorizado('El enlace de recuperación expiró o ya fue utilizado.');
      }

      const claveHash = await bcrypt.hash(nuevaClave, Number(process.env.BCRYPT_ROUNDS || 12));
      await usuarioModelo.actualizar(usuario.id, { claveHash });

      res.json({ datos: { restablecido: true, mensaje: 'Contraseña actualizada correctamente. Ya puedes iniciar sesión.' } });
    } catch (e) { next(e); }
  }
};

module.exports = autenticacionControlador;