const { error } = require('./excepciones');

function texto(valor, nombre, maximo, requerido = true) {
  const resultado = typeof valor === 'string' ? valor.trim() : '';
  if (requerido && !resultado) throw error.datos(`${nombre} es obligatorio.`);
  if (resultado.length > maximo) throw error.datos(`${nombre} supera ${maximo} caracteres.`);
  return resultado || null;
}

function correo(valor) {
  const resultado = texto(valor, 'El correo', 190).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resultado)) throw error.datos('El correo no tiene un formato válido.');
  return resultado;
}

function entero(valor, nombre, minimo, maximo) {
  const resultado = Number(valor);
  if (!Number.isInteger(resultado) || resultado < minimo || resultado > maximo) throw error.datos(`${nombre} debe ser un entero entre ${minimo} y ${maximo}.`);
  return resultado;
}

module.exports = { texto, correo, entero };
