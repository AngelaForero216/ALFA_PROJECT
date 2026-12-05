const { ErrorAplicacion } = require('../servicio/excepciones');
const { traducirErrorBd } = require('../servicio/erroresBd');

function manejadorErrores(err, req, res, next) {
  const problema = traducirErrorBd(err);
  if (!(problema instanceof ErrorAplicacion)) console.error(problema);
  const estado = problema.estado || 500;
  res.status(estado).json({
    error: problema.codigo || 'ERROR_INTERNO',
    mensaje: estado === 500 ? 'Ocurrió un error interno.' : problema.message,
    ...(problema.detalles ? { detalles: problema.detalles } : {})
  });
}

module.exports = { manejadorErrores };
