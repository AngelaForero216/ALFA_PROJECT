const { error } = require('./excepciones');

function traducirErrorBd(err) {
  if (['ER_DUP_ENTRY', 'ER_DUP_KEY'].includes(err.code)) {
    const campo = String(err.message).includes('correo') ? 'correo' : String(err.message).includes('documento') ? 'documento' : 'placa o serial de chasis';
    return error.conflicto(`Ya existe un registro con ese ${campo}.`);
  }
  if (['ER_ROW_IS_REFERENCED_2', 'ER_ROW_IS_REFERENCED'].includes(err.code)) return error.conflicto('No se puede eliminar: el registro todavía tiene datos relacionados.');
  if (['ECONNREFUSED', 'ETIMEDOUT', 'PROTOCOL_CONNECTION_LOST', 'ER_ACCESS_DENIED_ERROR', 'ER_BAD_DB_ERROR'].includes(err.code)) return error.baseDatos();
  return err;
}

module.exports = { traducirErrorBd };
