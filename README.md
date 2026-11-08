# ALFA PROJECT

Conexión entre moteros y talleres mediante una plataforma que los conecte y ayude de forma segura.

## Un solo proyecto, un solo puerto

Es un proyecto Node.js + Vite + TypeScript + Tailwind, con un solo
`npm install` y un solo servidor — nada de carpetas por módulo ni puertos
distintos.

```bash
npm install
npm run dev
```

Abre la URL que te muestre la terminal (algo como `http://localhost:5173/`) —
ahí están las 13 páginas del sistema funcionando juntas, con el mismo
diseño, la misma tipografía y los mismos componentes en todas.

## Organización por tipo de archivo

Los 5 módulos de negocio existen como grupos de páginas, pero la carpeta
que los separa es por **tipo de archivo**, no por módulo:

```
ALFA_PROYECT/
├── package.json
├── vite.config.ts
├── tsconfig.json
├── tailwind.config.ts
├── postcss.config.js
├── postgresql/                 ← base de datos compartida
│   ├── Alfa en Postgres.sql
│   └── respaldo_alfa.sql
├── public/                      ← logo-alfa.png
│
├── index.html                    ← Inicio: landing pública
├── login.html                     ← Inicio: iniciar sesión
├── registro.html                   ← Inicio: crear cuenta
├── recuperar.html                   ← Inicio: recuperar contraseña
├── dashboard.html                    ← Inicio: panel general por rol
├── usuarios.html                      ← Módulo 1: Gestión de Usuarios
├── perfil.html                         ← Módulo 1: perfil de la cuenta
├── motocicletas.html                    ← Módulo 2: Gestión de Motos
├── talleres.html                         ← Módulo 3: Gestión de Talleres
├── mantenimiento.html                     ← Módulo 4: Servicio de Mantenimiento
├── citas.html                              ← Módulo 5: Gestión Integral
├── cotizaciones.html                        ← Módulo 5: Gestión Integral
├── pagos.html                                ← Módulo 5: Gestión Integral
│
├── referencia-anterior-gestion-integral/     ← versión anterior del módulo 5
│                                                (no forma parte del build)
├── referencia-anterior-alfa-sitio-web/        ← páginas viejas de alfa-sitio-web
│                                                (no forma parte del build)
│
└── src/
    ├── scripts/                ← TODO el JavaScript/TypeScript
    │   ├── compartido/             (types.ts, data.ts, auth.ts, ui.ts,
    │   │                            crud.ts — sesión, permisos, tabla con
    │   │                            buscador; los usan todos los módulos)
    │   ├── inicio/                 (app.ts, login.ts, registro.ts,
    │   │                            recuperar.ts, dashboard.ts)
    │   ├── usuarios/                (usuarios.ts, perfil.ts)
    │   ├── motos/                   (motocicletas.ts)
    │   ├── talleres/                (talleres.ts)
    │   ├── mantenimiento/           (mantenimiento.ts)
    │   ├── citas/                   (citas.ts)
    │   ├── cotizaciones/            (cotizaciones.ts)
    │   └── pagos/                   (pagos.ts)
    └── styles/
        └── main.css            ← TODO el CSS/Tailwind, una sola hoja
                                   de estilos para las 13 páginas
```

Las 13 páginas comparten exactamente el mismo panel (sidebar + topbar),
los mismos componentes (`metal-panel`, `btn-gold`, tabla con buscador,
modal de crear/editar) y la misma hoja de estilos — por diseño, para que
ninguna se sienta como "otra aplicación" distinta.

### Por qué hay una carpeta `compartido/`

Login, registro, recuperar, el dashboard, y los CRUD de usuarios, motos,
talleres, mantenimiento, citas, cotizaciones y pagos necesitan las mismas
funciones (sesión, permisos por rol, formato de moneda, tabla con
buscador). Esa lógica vive una sola vez en `src/scripts/compartido/` y
cada página la importa desde ahí — no está copiada en ningún lado.

### Por qué una sola carpeta `postgresql/`

Todos los módulos leen y escriben sobre las mismas tablas (usuario, moto,
taller, servicio, cita, cotizacion, pago, etc.), así que la base de datos
es una sola para todo el sistema.

## Cuentas de prueba

| Correo | Contraseña | Rol |
|---|---|---|
| admin@alfa.com | Admin123* | Administrador |
| cliente@alfa.com | Moto123* | Motociclista |
| taller@alfa.com | Taller123* | Taller |

También puedes crear una cuenta nueva desde `registro.html` (queda con rol
motociclista) o recuperar la contraseña de cualquiera de estas desde
`recuperar.html`. Ambos flujos guardan los datos en el navegador
(localStorage), como simulación mientras no haya backend conectado.

## Verificación de punta a punta

Antes de esta entrega se corrió una prueba automatizada que simula un
navegador real (DOM + localStorage) y ejecuta el código tal cual, sin
reimplementarlo aparte. Se probaron 95 casos y los 95 pasaron:

- Login real (llenar el formulario y enviarlo) con las 3 cuentas demo.
- Crear cuenta nueva → queda logueada y aparece en el CRUD de Usuarios.
- Recuperar contraseña → la clave vieja deja de funcionar y la nueva sí.
- Las 3 cuentas (admin, motociclista, taller) entrando a las 9 páginas del
  panel: cada una carga sin errores en consola, y las páginas sin permiso
  redirigen en vez de mostrarse.
- Talleres visible completo para un motociclista, con los botones de
  crear/editar/eliminar deshabilitados.
- Motocicletas mostrando el taller asociado de cada moto.

## Permisos por rol (resumen)

| Módulo | Admin | Motociclista | Taller |
|---|---|---|---|
| Usuarios | todo | — (no tiene acceso) | — (no tiene acceso) |
| Motocicletas | todo | crea/edita/elimina **las suyas** | — |
| Talleres | todo | solo ver (catálogo) | edita el propio |
| Mantenimiento | todo | solo ver | crea/edita/elimina |
| Citas | todo | crea/edita/elimina **las suyas** | crea/edita/elimina |
| Cotizaciones | todo | solo ver **las suyas** | crea/edita/elimina |
| Pagos | todo | solo ver **los suyos** | crea/edita/elimina |

Esto ya está implementado y probado (no solo oculta botones: el código que
guarda/borra también revisa el permiso). Como el proyecto no tiene backend
real todavía — todo vive en el navegador —, la misma validación debe
repetirse del lado del servidor cuando conectes Node + PostgreSQL.

## Imagen de fondo (landing y pantallas de acceso)

El landing y las pantallas de login, crear cuenta y recuperar contraseña
usan de fondo la foto de moto vintage que se aportó para el proyecto
(`public/fondo-moto.webp`). Se recortó al contorno de la moto, se limpió el
fondo transparente y se convirtió a WebP (de ~4 MB a ~230 KB). Va detrás del
contenido, a baja opacidad y con un desvanecido superior, para que nunca
estorbe la lectura.

**Ojo con la marca de agua:** la imagen original trae marcas de agua de
"pngtree" incrustadas sobre la moto. A esta opacidad casi no se notan, pero
siguen ahí. Si más adelante consigues la versión con licencia (sin marca de
agua), solo reemplaza `public/fondo-moto.webp` por la nueva con **el mismo
nombre** — y, en la carpeta `ALFA_PROJECT-standalone`, `assets/fondo-moto.webp`.
No hay que tocar nada más.

## Dos versiones de este mismo proyecto

Esta carpeta es la versión **Node.js** (la que vale la pena usar para
seguir editando y aprendiendo): necesita `npm install` y `npm run dev` como
se explica arriba. Junto a esta carpeta, en el mismo ZIP, viene
`ALFA_PROJECT-standalone/` — la misma aplicación ya compilada a JavaScript
clásico (sin módulos, sin TypeScript, sin Tailwind por procesar), lista
para abrir con doble clic, sin instalar nada. Esa carpeta tiene su propio
LEEME explicando la diferencia y por qué conviene seguir desarrollando
aquí, no allá.

## Un recordatorio importante

Si abres cualquier `.html` con doble clic (`file:///...`) en vez de con
`npm run dev`, no va a funcionar. El navegador bloquea los
`<script type="module">` cargados así, y Tailwind/TypeScript necesitan que
Vite los procese en vivo. Siempre entra por la URL que te dé la terminal.

## Qué se dejó fuera del build (pero no se borró)

- `referencia-anterior-gestion-integral/`: la versión anterior de Citas,
  Cotizaciones y Pagos (con su propio diseño "Dark Biker Mechanical" y un
  flujo guiado de solicitar → citas → órdenes → historial). Se guardó por
  si quieres rescatar esa idea más adelante.
- `referencia-anterior-alfa-sitio-web/`: las páginas aún más antiguas del
  sitio estático original.
- Del ZIP original de `ALFA_PROYECT (2)` se eliminaron el archivo `ALFA BD`
  (vacío), la carpeta `docs/` (vacía) y la carpeta `stitch/` (solo tenía un
  README sin contenido de diseño).
