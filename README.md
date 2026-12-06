# ALFA PROJECT

Plataforma web bajo arquitectura **Modelo-Vista-Controlador (MVC)** que conecta motociclistas y talleres de forma segura, con autenticación mediante **JWT**, persistencia en base de datos y módulos CRUD para la gestión integral del sistema.

**Equipo de desarrollo y módulos:**
- **Luis Leon:** Módulo Gestión de Usuarios y Módulo Gestión de Motos
- **Angela Forero:** Módulo Gestión de Servicios
- **Felipe Bello:** Módulo Gestión de Talleres
- **Kevin Plazas:** Módulo Gestión Integral
- 
**Instructor:** Néstor  
**Repositorio:** `https://github.com/AngelaForero216/ALFA_PROJECT.git`

---

## Instalación y puesta en marcha (clonación limpia)

1. **Clonar el repositorio:**
   ```bash
   git clone [https://github.com/AngelaForero216/ALFA_PROJECT.git](https://github.com/AngelaForero216/ALFA_PROJECT.git)
   cd ALFA_PROJECT
Instalar dependencias:

Bash
npm install
Configurar variables de entorno:
Copia .env.example a .env y ajusta los valores de tu base de datos y clave JWT:

Bash
cp .env.example .env
Variables principales:

PORT (por defecto 3000)

DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD

JWT_SECRET, JWT_EXPIRES_IN, BCRYPT_ROUNDS

Preparar la base de datos:
Verifica que el servicio de base de datos esté activo y ejecuta el esquema correspondiente (db/schema.sql o postgresql/Alfa en Postgres.sql).

Iniciar el servidor:

Bash
npm run server
Abre la aplicación desde la URL local (por ejemplo, http://localhost:3000).

Acceso mediante túnel
Con el servidor corriendo en el puerto local configurado (por ejemplo, http://localhost:3000), levanta el túnel de acceso que estén utilizando y usa la URL pública generada para validar el inicio de sesión, el token JWT, la conexión a base de datos y las operaciones CRUD.

Estructura del proyecto
Plaintext
ALFA_PROJECT/
├── index.html                    ← Interfaz principal, login y tablero
├── package.json                  ← Scripts y dependencias (Express, JWT, bcryptjs, mysql2, etc.)
├── .env.example                  ← Plantilla de variables de entorno
├── assets/
│   ├── alfa-integration.js       ← Integración con API, sesión, navegación y módulos CRUD
│   └── script.js                 ← Scripts complementarios de interfaz
├── src/
│   ├── app.js                    ← Configuración de Express y middlewares
│   ├── server.js / server.cjs    ← Arranque del servidor
│   ├── configuracion/
│   │   └── conexionBd.js         ← Conexión a base de datos
│   ├── rutas/
│   │   ├── apiRutas.js
│   │   ├── autenticacionRutas.js
│   │   ├── motosRutas.js
│   │   └── usuariosRutas.js
│   ├── controlador/
│   │   ├── autenticacionControlador.js
│   │   ├── mantenimientoControlador.js
│   │   ├── motosControlador.js
│   │   └── usuariosControlador.js
│   ├── modelo/
│   │   ├── mantenimientoModelo.js
│   │   ├── motoModelo.js
│   │   ├── tallerModelo.js
│   │   ├── tecnicoModelo.js
│   │   └── usuarioModelo.js
│   ├── middleware/
│   │   ├── autenticacion.js      ← Verificación y protección de rutas con JWT
│   │   └── manejadorErrores.js
│   ├── servicio/
│   │   ├── erroresBd.js
│   │   ├── excepciones.js
│   │   └── validadores.js
│   ├── scripts/                  ← Módulos TypeScript / frontend compartidos
│   └── styles/
│       └── main.css
├── db/
│   └── schema.sql                ← Esquema SQL
└── postgresql/
    └── Alfa en Postgres.sql      ← Script SQL para PostgreSQL
Funcionalidades y mejoras implementadas
Autenticación y JWT: inicio de sesión conectado al backend con emisión y validación de tokens JWT en rutas protegidas.

CRUD de Gestión de Usuarios (Luis Leon): crear, consultar, editar y eliminar usuarios, roles y técnicos asociados con filtros.

CRUD de Gestión de Motos (Luis Leon): crear, consultar, editar y eliminar motocicletas, además de consultar historial, integrado mediante el flujo de diálogos.

Gestión de Servicios (Angela Forero): administración y seguimiento de servicios y mantenimiento dentro del sistema.

Gestión de Talleres (Felipe Bello): administración y consulta de talleres asociados en la plataforma.

Navegación y experiencia de usuario: el login respeta la vista seleccionada sin forzar redirecciones inesperadas, botones de editar/eliminar estandarizados con iconos y limpieza de botones redundantes de abrir módulo completo.

Documentación por bloque: comentarios en funciones y bloques de código indicando autoría y propósito.


> **Recordatorio rápido:** Una vez que guardes este archivo directamente en GitHub, recuerda ejecutar `git pull` en tu carpeta local `ALFA_GITHUB` para que tu copia local quede sincronizada con ese cambio.
