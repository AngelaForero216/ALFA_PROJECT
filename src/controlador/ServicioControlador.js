/* ==========================================================================
 * Archivo: src/controlador/ServicioControlador.js
 * Modificado por: Angela Forero
 * Para qué sirve: Controlador CRUD del módulo de Gestión de Servicios (POO).
 * ========================================================================== */
const ControladorBase = require('./ControladorBase');
const servicioModelo = require('../modelo/ServicioModelo');
const motoModelo = require('../modelo/motoModelo');
const mantenimientoModelo = require('../modelo/mantenimientoModelo');
const { error } = require('../servicio/excepciones');
const { texto, entero } = require('../servicio/validadores');

const TIPOS = ['CAMBIO_ACEITE', 'PINCHAZO', 'CAMBIO_PASTILLAS', 'MANTENIMIENTO_GENERAL', 'REPARACION', 'OTRO'];

class ServicioControlador extends ControladorBase {
  listar = async (req, res, next) => {
    try {
      const servicios = await servicioModelo.listar({
        rol: req.usuario.rol,
        usuarioId: req.usuario.id
      });
      this.ok(res, servicios);
    } catch (e) { next(e); }
  };

  talleres = async (req, res, next) => {
    try {
      const lista = await servicioModelo.listarTalleresActivos();
      this.ok(res, lista);
    } catch (e) { next(e); }
  };

  crear = async (req, res, next) => {
    try {
      const motoId = entero(req.body.motoId, 'La moto', 1, Number.MAX_SAFE_INTEGER);
      const moto = await motoModelo.buscarPorId(motoId);
      if (!moto) throw error.noEncontrado('La motocicleta no existe.');
      if (req.usuario.rol === 'MOTERO' && Number(moto.usuario_id) !== Number(req.usuario.id)) {
        throw error.prohibido('Solo puedes solicitar servicios para tus propias motos.');
      }

      const tipo = texto(req.body.tipo, 'El tipo de servicio', 30);
      if (!TIPOS.includes(tipo)) throw error.datos('El tipo de servicio no es válido.');
      const fechaServicio = texto(req.body.fechaServicio, 'La fecha del servicio', 10);
      const kilometraje = entero(req.body.kilometraje ?? moto.kilometraje, 'El kilometraje', 0, 2000000);
      const descripcion = texto(req.body.descripcion, 'La descripción', 500);
      const tallerId = req.body.tallerId ? entero(req.body.tallerId, 'El taller', 1, Number.MAX_SAFE_INTEGER) : null;
      const tecnicoId = req.body.tecnicoId ? entero(req.body.tecnicoId, 'El técnico', 1, Number.MAX_SAFE_INTEGER) : null;
      if (tecnicoId && (!tallerId || !(await mantenimientoModelo.tecnicoPerteneceATaller(tecnicoId, tallerId)))) {
        throw error.datos('El técnico debe pertenecer al taller seleccionado.');
      }
const costo = req.usuario.rol === 'MOTERO' || req.body.costo === undefined || req.body.costo === '' || req.body.costo === null ? null : Number(req.body.costo);      const proximoMantenimientoKm = req.body.proximoMantenimientoKm ? entero(req.body.proximoMantenimientoKm, 'El próximo kilometraje', kilometraje, 2000000) : null;
      const proximaFecha = req.body.proximaFecha || null;

      const creado = await servicioModelo.crear({
        motoId, tallerId, tecnicoId, fechaServicio, kilometraje, tipo,
        descripcion, costo, proximoMantenimientoKm, proximaFecha,
        registradoPor: req.usuario.id
      });
      this.ok(res, creado, 201);
    } catch (e) { next(e); }
  };

  actualizar = async (req, res, next) => {
    try {
      const id = entero(req.params.id, 'El servicio', 1, Number.MAX_SAFE_INTEGER);
      const actual = await servicioModelo.buscarPorId(id);
      if (!actual) throw error.noEncontrado('El servicio no existe.');
      if (req.usuario.rol === 'MOTERO' && Number(actual.moto_usuario_id) !== Number(req.usuario.id)) throw error.prohibido();
      if (req.usuario.rol === 'TALLER' && Number(actual.taller_usuario_id) !== Number(req.usuario.id)) throw error.prohibido();

      const tipo = texto(req.body.tipo || actual.tipo, 'El tipo de servicio', 30);
      if (!TIPOS.includes(tipo)) throw error.datos('El tipo de servicio no es válido.');
      const fechaServicio = texto(req.body.fechaServicio || String(actual.fecha_servicio).slice(0, 10), 'La fecha', 10);
      const kilometraje = entero(req.body.kilometraje ?? actual.kilometraje, 'El kilometraje', 0, 2000000);
      const descripcion = texto(req.body.descripcion ?? actual.descripcion, 'La descripción', 500);
      const tallerId = req.body.tallerId === '' ? null : entero(req.body.tallerId ?? actual.taller_id, 'El taller', 1, Number.MAX_SAFE_INTEGER);
      const tecnicoId = req.body.tecnicoId === '' || req.body.tecnicoId === null ? null : entero(req.body.tecnicoId ?? actual.tecnico_id, 'El técnico', 1, Number.MAX_SAFE_INTEGER);
const costo = req.usuario.rol === 'MOTERO' ? actual.costo : (req.body.costo === '' || req.body.costo === null ? null : Number(req.body.costo ?? actual.costo));      const proximoMantenimientoKm = req.body.proximoMantenimientoKm ? entero(req.body.proximoMantenimientoKm, 'El próximo kilometraje', kilometraje, 2000000) : null;
      const proximaFecha = req.body.proximaFecha || null;

      const actualizado = await servicioModelo.actualizar(id, {
        tallerId, tecnicoId, fechaServicio, kilometraje, tipo,
        descripcion, costo, proximoMantenimientoKm, proximaFecha
      });
      this.ok(res, actualizado);
    } catch (e) { next(e); }
  };

  eliminar = async (req, res, next) => {
    try {
      const id = entero(req.params.id, 'El servicio', 1, Number.MAX_SAFE_INTEGER);
      const actual = await servicioModelo.buscarPorId(id);
      if (!actual) throw error.noEncontrado('El servicio no existe.');
      if (req.usuario.rol === 'MOTERO' && Number(actual.moto_usuario_id) !== Number(req.usuario.id)) throw error.prohibido();

      await servicioModelo.eliminar(id);
      this.ok(res, { eliminado: true });
    } catch (e) { next(e); }
  };
}

module.exports = new ServicioControlador();