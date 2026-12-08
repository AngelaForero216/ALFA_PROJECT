/* ==========================================================================
 * Archivo: src/controlador/motosControlador.js
 * Modificado por: Angela Forero
 * Para qué sirve: Controla las peticiones HTTP (listar, crear, editar, eliminar e historial) del módulo de Gestión de Motos.
 * ========================================================================== */
const motoModelo = require('../modelo/motoModelo');
const mantenimientoModelo = require('../modelo/mantenimientoModelo');
const usuarioModelo = require('../modelo/usuarioModelo');
const { error } = require('../servicio/excepciones');
const { texto, entero } = require('../servicio/validadores');

const ESTADOS = ['ACTIVA', 'EN_MANTENIMIENTO', 'INACTIVA'];

function validarId(valor) {
  const id = Number(valor);
  if (!Number.isSafeInteger(id) || id < 1) throw error.datos('El identificador no es válido.');
  return id;
}

function normalizar(d, requerido = true) {
  const r = {};
  const campos = [['placa', 'La placa', 10], ['marca', 'La marca', 60], ['modelo', 'El modelo', 80]];
  for (const [key, label, max] of campos) {
    if (d[key] !== undefined || requerido) r[key] = texto(d[key], label, max).toUpperCase();
  }
  for (const [key, label, min, max] of [['anio', 'El año', 1950, new Date().getFullYear() + 1], ['cilindrajeCc', 'El cilindraje', 1, 3000], ['kilometraje', 'El kilometraje', 0, 2000000]]) {
    if (d[key] !== undefined || requerido) r[key] = entero(d[key], label, min, max);
  }
  for (const [key, label, max] of [['color', 'El color', 40], ['serialChasis', 'El serial de chasis', 80]]) {
    if (d[key] !== undefined || requerido) r[key] = texto(d[key], label, max, false);
  }
  for (const [key, label] of [['soatHasta', 'La fecha del SOAT'], ['tecnomecanicaHasta', 'La fecha de tecnomecánica']]) {
    if (d[key] !== undefined || requerido) {
      const val = d[key];
      if (val && !/^\d{4}-\d{2}-\d{2}$/.test(val)) throw error.datos(`${label} debe tener formato AAAA-MM-DD.`);
      r[key] = val || null;
    }
  }
  if (d.estado !== undefined || requerido) {
    r.estado = d.estado || 'ACTIVA';
    if (!ESTADOS.includes(r.estado)) throw error.datos('El estado de la moto no es válido.');
  }
  if (d.usuarioId !== undefined || requerido) r.usuarioId = entero(d.usuarioId, 'El propietario', 1, Number.MAX_SAFE_INTEGER);
  return r;
}

const motosControlador = {
  async listar(req, res, next) {
    try {
      const propio = req.usuario.rol === 'MOTERO';
      const tallerUsuarioId = req.usuario.rol === 'TALLER' ? req.usuario.id : null;
      res.json({ datos: await motoModelo.listar({ usuarioId: req.usuario.id, propio, tallerUsuarioId }) });
    } catch (e) { next(e); }
  },
  async ver(req, res, next) {
    try {
      const moto = await motoModelo.buscarPorId(validarId(req.params.id));
      if (!moto) throw error.noEncontrado('La moto no existe.');
      if (req.usuario.rol === 'MOTERO' && Number(moto.usuario_id) !== Number(req.usuario.id)) throw error.prohibido();
      if (req.usuario.rol === 'TALLER' && !(await mantenimientoModelo.perteneceAMotoDeTaller(moto.id, req.usuario.id))) throw error.prohibido();
      res.json({ datos: moto });
    } catch (e) { next(e); }
  },
  async crear(req, res, next) {
    try {
      if (req.usuario.rol === 'MOTERO') req.body.usuarioId = req.usuario.id;
      const d = normalizar(req.body);
      if (!(await usuarioModelo.buscarPorId(d.usuarioId))) throw error.datos('El propietario indicado no existe.');
      res.status(201).json({ datos: await motoModelo.crear(d) });
    } catch (e) { next(e); }
  },
  async actualizar(req, res, next) {
    try {
      const id = validarId(req.params.id);
      const moto = await motoModelo.buscarPorId(id);
      if (!moto) throw error.noEncontrado('La moto no existe.');
      if (req.usuario.rol === 'MOTERO' && Number(moto.usuario_id) !== Number(req.usuario.id)) throw error.prohibido();
      if (req.usuario.rol === 'MOTERO') delete req.body.usuarioId;
      const d = normalizar(req.body, false);
      if (d.usuarioId && !(await usuarioModelo.buscarPorId(d.usuarioId))) throw error.datos('El propietario indicado no existe.');
      res.json({ datos: await motoModelo.actualizar(id, d) });
    } catch (e) { next(e); }
  },
  async eliminar(req, res, next) {
    try {
      const id = validarId(req.params.id);
      const moto = await motoModelo.buscarPorId(id);
      if (!moto) throw error.noEncontrado('La moto no existe.');
      if (req.usuario.rol === 'MOTERO' && Number(moto.usuario_id) !== Number(req.usuario.id)) throw error.prohibido();
      await motoModelo.eliminar(id);
      res.json({ datos: { eliminado: true } });
    } catch (e) { next(e); }
  }
};

module.exports = motosControlador;
