# ALFA PROJECT

Plataforma web bajo arquitectura **Modelo-Vista-Controlador (MVC)** que conecta motociclistas y talleres de forma segura, con autenticación mediante **JWT**, persistencia en base de datos y módulos CRUD para la gestión integral del sistema.

**Equipo de desarrollo y módulos:**
- **Luis Leon:** Módulo Gestión de Usuarios y Módulo Gestión de Motos
- **Angela Forero:** Módulo Gestión de Servicios
- **Felipe Bello:** Módulo Gestión de Talleres
- **Kevin Plazas:** Módulo Gestión Integral

**Instructor:** Néstor  
**Repositorio:** `https://github.com/AngelaForero216/ALFA_PROJECT.git`

---

## Instalación y puesta en marcha (clonación limpia)

1. **Clonar el repositorio:**
   ```bash
   git clone https://github.com/AngelaForero216/ALFA_PROJECT.git
   cd ALFA_PROJECT
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **Configurar variables de entorno:**
   Copia `.env.example` a `.env` y ajusta los valores de tu base de datos y clave JWT:
   ```bash
   cp .env.example .env
   ```
   Variables principales:
   - `PORT` (por defecto `3000`)
   - `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`
   - `JWT_SECRET` (mínimo 32 caracteres), `JWT_EXPIRES_IN`, `BCRYPT_ROUNDS`

4. **Preparar la base de datos:**
   Verifica que el servicio de MariaDB/MySQL esté activo, crea la base de datos `alfa` y ejecuta el esquema `db/schema.sql`.

5. **Cargar los 3 perfiles de prueba (recomendado):**
   Para poder ingresar directamente con las 3 placas de acceso rápido de la pantalla de inicio (`ADMINISTRADOR`, `MOTERO` y `TALLER`), ejecuta una sola vez:
   ```bash
   node seed.cjs
   ```
   Perfiles creados:
   - **Administrador:** `admin@alfa.com` / `Adminalfa2026+`
   - **Motero:** `motero@alfa.com` / `MoteroTrack2024!`
   - **Taller:** `taller@alfa.com` / `TallerBox2024!`

   *(También puedes crear cuentas nuevas directamente desde el botón **REGÍSTRATE** en el modal de inicio de sesión).*

6. **Iniciar el servidor:**
   ```bash
   npm run server
   ```
   Abre la aplicación desde la URL local: `http://localhost:3000`.

---

## Acceso mediante túnel
Con el servidor corriendo en el puerto local configurado (`http://localhost:3000`), levanta el túnel de acceso que estén utilizando y usa la URL pública generada para validar el inicio de sesión, el token JWT, la conexión a base de datos y las operaciones CRUD.

---

## Estructura del proyecto

```text
ALFA_PROJECT/
├── index.html                    ← Interfaz principal, login y tablero
├── package.json                  ← Scripts y dependencias (Express, JWT, bcryptjs, mysql2, etc.)
├── .env.example                  ← Plantilla de variables de entorno
├── seed.cjs                      ← Script inicial para crear los 3 perfiles de prueba en BD
├── assets/
│   ├── alfa-integration.js       ← Integración con API, sesión, navegación y módulos CRUD
│   └── script.js                 ← Scripts complementarios de interfaz
├── src/
│   ├── app.js                    ← Configuración de Express y middlewares
│   ├── server.js / server.cjs    ← Arranque del servidor
│   ├── configuracion/
│   │   └── conexionBd.js         ← Conexión a base de datos MariaDB/MySQL
│   ├── rutas/
│   │   ├── apiRutas.js
│   │   ├── autenticacionRutas.js
│   │   ├── motosRutas.js
│   │   ├── serviciosRutas.js     ← Rutas REST de Gestión de Servicios
│   │   └── usuariosRutas.js
│   ├── controlador/
│   │   ├── ControladorBase.js    ← Clase base de controladores (POO)
│   │   ├── ServicioControlador.js← Controlador CRUD de Gestión de Servicios (hereda de ControladorBase)
│   │   ├── autenticacionControlador.js
│   │   ├── mantenimientoControlador.js
│   │   ├── motosControlador.js
│   │   └── usuariosControlador.js
│   ├── modelo/
│   │   ├── ModeloBase.js         ← Clase base de modelos con acceso al pool BD (POO)
│   │   ├── ServicioModelo.js     ← Modelo CRUD de servicios (hereda de ModeloBase)
│   │   ├── mantenimientoModelo.js
│   │   ├── motoModelo.js
│   │   ├── tallerModelo.js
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
│   └── schema.sql                ← Esquema SQL (5 tablas en MariaDB/MySQL)
└── postgresql/
    └── Alfa en Postgres.sql      ← Script SQL de referencia para PostgreSQL
```

---

## Funcionalidades y mejoras implementadas

- **Autenticación y JWT:** inicio de sesión conectado al backend con emisión y validación de tokens JWT en rutas protegidas.
- **CRUD de Gestión de Usuarios (Luis Leon):** crear, consultar, editar y eliminar usuarios, roles y técnicos asociados con filtros.
- **CRUD de Gestión de Motos (Luis Leon):** crear, consultar, editar y eliminar motocicletas (habilitado para `ADMINISTRADOR` y `MOTERO` sobre sus propias motos), además de consultar historial y alertas de mantenimiento.
- **Gestión de Servicios (Angela Forero):** CRUD completo conectado a `/api/servicios` bajo arquitectura MVC con Programación Orientada a Objetos (clases y herencia: `ModeloBase` → `ServicioModelo` y `ControladorBase` → `ServicioControlador`). Permite al `MOTERO` solicitar, consultar, editar y eliminar sus servicios (sin modificar costos), y al `TALLER` / `ADMINISTRADOR` consultar, gestionar y asignar costos.
- **Gestión de Talleres (Felipe Bello):** administración y consulta de talleres asociados en la plataforma.
- **Navegación y experiencia de usuario:** el login respeta la vista seleccionada sin forzar redirecciones inesperadas, botones de editar/eliminar estandarizados y soporte para registro de Motero y Taller.
- **Documentación por bloque:** comentarios en funciones y clases indicando autoría y propósito.



> **Recordatorio rápido:** Una vez que guardes este archivo directamente en GitHub, recuerda ejecutar `git pull` en tu carpeta local `ALFA_GITHUB` para que tu copia local quede sincronizada con ese cambio.
