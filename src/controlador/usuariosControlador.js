/* ==========================================================================
 * Archivo: src/controlador/usuariosControlador.js
 * Modificado por: Luis Leon
 * Para qué sirve: Controla las peticiones HTTP (listar, crear, editar, eliminar y consultar técnicos) del módulo de Gestión de Usuarios.
 * ========================================================================== */
const bcrypt = require('bcryptjs');
const usuarioModelo = require('../modelo/usuarioModelo');
const tecnicoModelo = require('../modelo/tecnicoModelo');
const { error } = require('../servicio/excepciones');
const { texto, correo } = require('../servicio/validadores');

const ROLES = ['ADMINISTRADOR', 'MOTERO', 'TALLER'];
const ESTADOS = ['ACTIVO', 'INACTIVO'];
const claveHash = async (clave, obligatoria = false) => {
  if (!clave && !obligatoria) return undefined;
  const segura = texto(clave, 'La contraseña', 120);
  if (segura.length < 10) throw error.datos('La contraseña debe tener al menos 10 caracteres.');
  return bcrypt.hash(segura, Number(process.env.BCRYPT_ROUNDS || 12));
};

const usuariosControlador = {
  async listar(req, res, next) { try { res.json({ datos: await usuarioModelo.listar() }); } catch (e) { next(e); } },
  async ver(req, res, next) { try { const u = await usuarioModelo.buscarPorId(req.params.id); if (!u) throw error.noEncontrado('El usuario no existe.'); res.json({ datos: u }); } catch (e) { next(e); } },
  async listarTecnicos(req, res, next) {
    try {
      const id = Number(req.params.id);
      if (!Number.isSafeInteger(id) || id < 1) throw error.datos('El identificador del local no es válido.');
      const usuario = await usuarioModelo.buscarPorId(id);
      if (!usuario) throw error.noEncontrado('El local no existe.');
      if (usuario.rol !== 'TALLER') throw error.datos('El usuario indicado no corresponde a un local Taller.');
      res.json({ datos: await tecnicoModelo.listarPorUsuarioTaller(id) });
    } catch (e) { next(e); }
  },
  async crear(req, res, next) {
    try {
      const rol = texto(req.body.rol, 'El perfil', 20);
      const estado = req.body.estado || 'ACTIVO';
      if (!ROLES.includes(rol) || !ESTADOS.includes(estado)) throw error.datos('El perfil o estado no es válido.');
      const u = await usuarioModelo.crear({ nombre: texto(req.body.nombre, 'El nombre', 120), documento: texto(req.body.documento, 'El documento', 30), correo: correo(req.body.correo), telefono: texto(req.body.telefono, 'El teléfono', 30, false), rol, estado, claveHash: await claveHash(req.body.clave, true) });
      res.status(201).json({ datos: u });
    } catch (e) { next(e); }
  },
  async actualizar(req, res, next) {
    try {
      const id = Number(req.params.id);
      if (!Number.isSafeInteger(id) || id < 1) throw error.datos('El identificador no es válido.');
      const actual = await usuarioModelo.buscarPorId(id);
      if (!actual) throw error.noEncontrado('El usuario no existe.');
      const d = {};
      for (const k of ['nombre', 'documento', 'telefono']) if (req.body[k] !== undefined) d[k] = texto(req.body[k], k, k === 'nombre' ? 120 : 30, k !== 'telefono');
      if (req.body.correo !== undefined) d.correo = correo(req.body.correo);
      if (req.body.rol !== undefined) { if (!ROLES.includes(req.body.rol)) throw error.datos('El perfil no es válido.'); d.rol = req.body.rol; }
      if (req.body.estado !== undefined) { if (!ESTADOS.includes(req.body.estado)) throw error.datos('El estado no es válido.'); d.estado = req.body.estado; }
      d.claveHash = await claveHash(req.body.clave);
      if (id === req.usuario.id && (d.estado === 'INACTIVO' || (d.rol && d.rol !== 'ADMINISTRADOR'))) throw error.conflicto('No puedes inactivar ni quitarte el perfil administrador.');
      res.json({ datos: await usuarioModelo.actualizar(id, d) });
    } catch (e) { next(e); }
  },
  async eliminar(req, res, next) {
    try {
      const id = Number(req.params.id);
      if (!Number.isSafeInteger(id) || id < 1) throw error.datos('El identificador no es válido.');
      if (id === req.usuario.id) throw error.conflicto('No puedes eliminar tu propia cuenta.');
      if (!(await usuarioModelo.eliminar(id))) throw error.noEncontrado('El usuario no existe.');
      res.json({ datos: { eliminado: true } });
    } catch (e) { next(e); }
  }
};

module.exports = usuariosControlador;

