require('dotenv').config();
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');

async function seed() {
  const db = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || 'alfa'
  });

  const rondas = Number(process.env.BCRYPT_ROUNDS || 12);
  const usuarios = [
    ['Administador', '1000000001', 'admin@alfa.com', '3000000001', 'Adminalfa2026+', 'ADMINISTRADOR'],
    ['Motero', '1000000002', 'motero@alfa.com', '3000000002', 'MoteroTrack2024!', 'MOTERO'],
    ['Taller', '1000000003', 'taller@alfa.com', '3000000003', 'TallerBox2024!', 'TALLER']
  ];

  for (const [nombre, doc, correo, tel, clave, rol] of usuarios) {
    const hash = await bcrypt.hash(clave, rondas);
    await db.execute(
      `INSERT IGNORE INTO usuarios (nombre, documento, correo, telefono, clave_hash, rol, estado)
       VALUES (?, ?, ?, ?, ?, ?, 'ACTIVO')`,
      [nombre, doc, correo, tel, hash, rol]
    );
  }

  const [[tallerUser]] = await db.execute('SELECT id FROM usuarios WHERE correo = ?', ['taller@alfa.com']);
  if (tallerUser) {
    await db.execute(
      `INSERT IGNORE INTO talleres (usuario_id, nombre_local, tipo_taller, direccion, telefono)
       VALUES (?, 'ALFA Centro', 'MANTENIMIENTO', 'Paddock Central #402', '3000000003')`,
      [tallerUser.id]
    );
  }

  await db.end();
  console.log('Perfiles de prueba creados correctamente.');
}

seed().catch(err => { console.error(err); process.exit(1); });