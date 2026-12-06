const motoModelo = require('../modelo/motoModelo');
const mantenimientoModelo = require('../modelo/mantenimientoModelo');
const { error } = require('../servicio/excepciones');
const { texto, entero } = require('../servicio/validadores');

const TIPOS = ['CAMBIO_ACEITE', 'PINCHAZO', 'CAMBIO_PASTILLAS', 'MANTENIMIENTO_GENERAL', 'REPARACION', 'OTRO'];
const fechaValida = valor => /^\d{4}-\d{2}-\d{2}$/.test(valor || '') && !Number.isNaN(Date.parse(`${valor}T00:00:00Z`)) && new Date(`${valor}T00:00:00Z`).toISOString().slice(0, 10) === valor;
const hoyBogota = () => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en', { timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
};

const mantenimientoControlador = {
  async listar(req, res, next) {
    try {
      const motoId = Number(req.params.id);
      if (!Number.isSafeInteger(motoId) || motoId < 1) throw error.datos('El identificador de la moto no es válido.');
      const moto = await motoModelo.buscarPorId(motoId);
      if (!moto) throw error.noEncontrado('La moto no existe.');
      if (req.usuario.rol === 'MOTERO' && Number(moto.usuario_id) !== Number(req.usuario.id)) throw error.prohibido();
      const tallerUsuarioId = req.usuario.rol === 'TALLER' ? req.usuario.id : null;
      if (tallerUsuarioId && !(await mantenimientoModelo.perteneceAMotoDeTaller(motoId, tallerUsuarioId))) throw error.prohibido();
      const historial = await mantenimientoModelo.listarPorMoto(motoId, tallerUsuarioId);
      const programacion = historial.find(h => h.proximo_mantenimiento_km !== null || h.proxima_fecha !== null) || null;
      const alertas = [];
      if (programacion?.proximo_mantenimiento_km !== null && programacion?.proximo_mantenimiento_km !== undefined && Number(moto.kilometraje) >= Number(programacion.proximo_mantenimiento_km)) {
        alertas.push({ nivel: 'VENCIDO', motivo: 'KILOMETRAJE', mensaje: `Mantenimiento vencido por kilometraje (${Number(moto.kilometraje).toLocaleString('es-CO')} km).` });
      }
      if (programacion?.proxima_fecha) {
        const hoy = hoyBogota();
        const dias = Math.floor((Date.parse(`${programacion.proxima_fecha}T00:00:00Z`) - Date.parse(`${hoy}T00:00:00Z`)) / 86400000);
        if (dias <= 0) alertas.push({ nivel: 'VENCIDO', motivo: 'FECHA', mensaje: `Mantenimiento vencido desde ${programacion.proxima_fecha}.` });
        else if (dias <= 30) alertas.push({ nivel: 'PROXIMO', motivo: 'FECHA', mensaje: `Mantenimiento recomendado en ${dias} día(s), antes del ${programacion.proxima_fecha}.` });
      }
      if (programacion?.proximo_mantenimiento_km !== null && programacion?.proximo_mantenimiento_km !== undefined) {
        const faltanKm = Number(programacion.proximo_mantenimiento_km) - Number(moto.kilometraje);
        if (faltanKm > 0 && faltanKm <= 500) alertas.push({ nivel: 'PROXIMO', motivo: 'KILOMETRAJE', mensaje: `Mantenimiento recomendado dentro de ${faltanKm.toLocaleString('es-CO')} km.` });
      }
      res.json({ datos: { moto, historial, proximoMantenimiento: programacion, alertas } });
    } catch (e) { next(e); }
  },
  async crear(req, res, next) {
    try {
      const motoId = Number(req.params.id);
      if (!Number.isSafeInteger(motoId) || motoId < 1) throw error.datos('El identificador de la moto no es válido.');
      const moto = await motoModelo.buscarPorId(motoId);
      if (!moto) throw error.noEncontrado('La moto no existe.');
      const fechaServicio = req.body.fechaServicio;
      if (!fechaValida(fechaServicio) || fechaServicio > hoyBogota()) throw error.datos('La fecha del servicio no es válida.');
      const kilometraje = entero(req.body.kilometraje, 'El kilometraje del servicio', 0, Number(moto.kilometraje));
      const tipo = texto(req.body.tipo, 'El tipo de servicio', 30);
      if (!TIPOS.includes(tipo)) throw error.datos('El tipo de servicio no es válido.');
      const descripcion = texto(req.body.descripcion, 'La descripción', 500);
      const tallerUsuarioId = req.body.tallerUsuarioId ? entero(req.body.tallerUsuarioId, 'El taller', 1, Number.MAX_SAFE_INTEGER) : null;
      const tallerId = tallerUsuarioId ? await mantenimientoModelo.tallerIdPorUsuario(tallerUsuarioId) : null;
      if (tallerUsuarioId && !tallerId) throw error.datos('El usuario seleccionado no corresponde a un local Taller.');
      const tecnicoId = req.body.tecnicoId ? entero(req.body.tecnicoId, 'El técnico', 1, Number.MAX_SAFE_INTEGER) : null;
      if (tecnicoId && (!tallerId || !(await mantenimientoModelo.tecnicoPerteneceATaller(tecnicoId, tallerId)))) throw error.datos('El técnico debe pertenecer al taller seleccionado.');
      const proximoMantenimientoKm = req.body.proximoMantenimientoKm ? entero(req.body.proximoMantenimientoKm, 'El próximo kilometraje de mantenimiento', kilometraje, 2000000) : null;
      const proximaFecha = req.body.proximaFecha || null;
      if (proximaFecha && !fechaValida(proximaFecha)) throw error.datos('La próxima fecha de mantenimiento no es válida.');
      const costo = req.body.costo === undefined || req.body.costo === '' ? null : Number(req.body.costo);
      if (costo !== null && (!Number.isFinite(costo) || costo < 0 || costo > 99999999.99)) throw error.datos('El costo debe ser un valor positivo válido.');
      const datos = await mantenimientoModelo.crear({ motoId, tallerId, tecnicoId, fechaServicio, kilometraje, tipo, descripcion, costo, proximoMantenimientoKm, proximaFecha, registradoPor: req.usuario.id });
      res.status(201).json({ datos });
    } catch (e) { next(e); }
  }
};

module.exports = mantenimientoControlador;
