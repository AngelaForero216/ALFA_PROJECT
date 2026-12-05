require('dotenv').config();

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('Configura JWT_SECRET en .env con al menos 32 caracteres.');
  process.exit(1);
}

const app = require('./app');
const { verificarConexion } = require('./configuracion/conexionBd');
const puerto = Number(process.env.PORT || 3000);

verificarConexion()
  .then(() => app.listen(puerto, () => console.log(`ALFA disponible en http://localhost:${puerto}`)))
  .catch(err => {
    console.error('No se pudo conectar con MariaDB. Revisa .env y que el servicio esté activo.', err.code || err.message);
    process.exit(1);
  });
