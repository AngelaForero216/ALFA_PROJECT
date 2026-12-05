class ErrorAplicacion extends Error {
  constructor(mensaje, estado = 500, codigo = 'ERROR_INTERNO', detalles) {
    super(mensaje);
    this.name = 'ErrorAplicacion';
    this.estado = estado;
    this.codigo = codigo;
    this.detalles = detalles;
  }
}

const error = {
  datos: (mensaje, detalles) => new ErrorAplicacion(mensaje, 400, 'DATOS_INVALIDOS', detalles),
  noAutorizado: (mensaje = 'Debes iniciar sesión.') => new ErrorAplicacion(mensaje, 401, 'NO_AUTORIZADO'),
  prohibido: (mensaje = 'Tu perfil no tiene permiso para esta acción.') => new ErrorAplicacion(mensaje, 403, 'SIN_PERMISO'),
  noEncontrado: (mensaje = 'El registro no existe.') => new ErrorAplicacion(mensaje, 404, 'NO_ENCONTRADO'),
  conflicto: (mensaje) => new ErrorAplicacion(mensaje, 409, 'CONFLICTO'),
  baseDatos: () => new ErrorAplicacion('No hay conexión con la base de datos. Revisa que MariaDB esté encendida y la configuración local.', 503, 'BASE_DATOS_NO_DISPONIBLE')
};

module.exports = { ErrorAplicacion, error };
