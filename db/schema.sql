-- ALFA: esquema inicial no destructivo para MariaDB 10.4+.

CREATE TABLE IF NOT EXISTS usuarios (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(120) NOT NULL,
  documento VARCHAR(30) NOT NULL,
  correo VARCHAR(190) NOT NULL,
  telefono VARCHAR(30) NULL,
  clave_hash VARCHAR(255) NOT NULL,
  rol ENUM('ADMINISTRADOR','MOTERO','TALLER') NOT NULL DEFAULT 'MOTERO',
  estado ENUM('ACTIVO','INACTIVO') NOT NULL DEFAULT 'ACTIVO',
  ultimo_ingreso DATETIME NULL,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_usuarios_documento (documento),
  UNIQUE KEY uq_usuarios_correo (correo),
  KEY ix_usuarios_rol_estado (rol, estado)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS motos (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id BIGINT UNSIGNED NOT NULL,
  placa VARCHAR(10) NOT NULL,
  marca VARCHAR(60) NOT NULL,
  modelo VARCHAR(80) NOT NULL,
  anio SMALLINT UNSIGNED NOT NULL,
  color VARCHAR(40) NULL,
  cilindraje_cc SMALLINT UNSIGNED NOT NULL,
  serial_chasis VARCHAR(80) NULL,
  soat_hasta DATE NULL,
  tecnomecanica_hasta DATE NULL,
  kilometraje INT UNSIGNED NOT NULL DEFAULT 0,
  estado ENUM('ACTIVA','EN_MANTENIMIENTO','INACTIVA') NOT NULL DEFAULT 'ACTIVA',
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_motos_placa (placa),
  UNIQUE KEY uq_motos_serial_chasis (serial_chasis),
  KEY ix_motos_usuario (usuario_id),
  CONSTRAINT fk_motos_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS talleres (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id BIGINT UNSIGNED NOT NULL,
  nombre_local VARCHAR(120) NOT NULL,
  tipo_taller VARCHAR(60) NOT NULL DEFAULT 'MANTENIMIENTO',
  direccion VARCHAR(180) NULL,
  telefono VARCHAR(30) NULL,
  estado ENUM('ACTIVO','INACTIVO') NOT NULL DEFAULT 'ACTIVO',
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_taller_usuario (usuario_id),
  UNIQUE KEY uq_taller_nombre_local (nombre_local),
  CONSTRAINT fk_taller_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tecnicos_taller (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  taller_id BIGINT UNSIGNED NOT NULL,
  nombre VARCHAR(120) NOT NULL,
  documento VARCHAR(30) NOT NULL,
  especialidad VARCHAR(100) NOT NULL,
  telefono VARCHAR(30) NULL,
  estado ENUM('ACTIVO','INACTIVO') NOT NULL DEFAULT 'ACTIVO',
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_tecnico_documento (documento),
  KEY ix_tecnicos_taller_estado (taller_id, estado),
  CONSTRAINT fk_tecnico_taller FOREIGN KEY (taller_id) REFERENCES talleres(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS mantenimientos_moto (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  moto_id BIGINT UNSIGNED NOT NULL,
  taller_id BIGINT UNSIGNED NULL,
  tecnico_id BIGINT UNSIGNED NULL,
  fecha_servicio DATE NOT NULL,
  kilometraje INT UNSIGNED NOT NULL,
  tipo ENUM('CAMBIO_ACEITE','PINCHAZO','CAMBIO_PASTILLAS','MANTENIMIENTO_GENERAL','REPARACION','OTRO') NOT NULL,
  descripcion VARCHAR(500) NOT NULL,
  costo DECIMAL(10,2) NULL,
  proximo_mantenimiento_km INT UNSIGNED NULL,
  proxima_fecha DATE NULL,
  registrado_por_usuario_id BIGINT UNSIGNED NULL,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_mantenimiento_moto_fecha (moto_id, fecha_servicio),
  KEY ix_mantenimiento_taller_moto (taller_id, moto_id),
  KEY ix_mantenimiento_tecnico (tecnico_id),
  CONSTRAINT fk_mantenimiento_moto FOREIGN KEY (moto_id) REFERENCES motos(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_mantenimiento_taller FOREIGN KEY (taller_id) REFERENCES talleres(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_mantenimiento_tecnico FOREIGN KEY (tecnico_id) REFERENCES tecnicos_taller(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_mantenimiento_usuario FOREIGN KEY (registrado_por_usuario_id) REFERENCES usuarios(id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;
