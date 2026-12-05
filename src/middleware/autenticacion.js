const jwt = require('jsonwebtoken');
const { error } = require('../servicio/excepciones');

function verificarToken(req, res, next) {
  const encabezado = req.get('authorization') || '';
  const token = encabezado.startsWith('Bearer ') ? encabezado.slice(7) : '';
  if (!token) return next(error.noAutorizado());
  try {
    const datos = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = { id: Number(datos.sub), rol: datos.rol, nombre: datos.nombre };
    next();
  } catch { next(error.noAutorizado('La sesión venció o no es válida. Inicia sesión de nuevo.')); }
}

function permitirRoles(...roles) {
  return (req, res, next) => roles.includes(req.usuario?.rol) ? next() : next(error.prohibido());
}

module.exports = { verificarToken, permitirRoles };
