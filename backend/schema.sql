-- ============================================================
-- SCHEMA: Sistema Conecta — Atenciones Psicosociales SENA
-- PostgreSQL 15+ | Normalizado en 3FN
-- Alineado con diccionario de datos RETO C
-- ============================================================

-- ── Extensiones ───────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- CATÁLOGO: ROL
-- Define perfiles de acceso diferenciados (HU-05, PA-05)
-- ============================================================
CREATE TABLE rol (
    id_rol      SERIAL PRIMARY KEY,
    nombre      VARCHAR(50)  NOT NULL UNIQUE
                CHECK (nombre IN ('ADMINISTRADOR','COORDINADOR','PROFESIONAL_PSICOSOCIAL','APRENDIZ')),
    descripcion VARCHAR(255) NOT NULL
);

-- ============================================================
-- CATÁLOGO: COORDINACION
-- Unidades académicas/administrativas (HU-04, PBI007, PBI012)
-- ============================================================
CREATE TABLE coordinacion (
    id_coordinacion SERIAL PRIMARY KEY,
    codigo          VARCHAR(20)  NOT NULL UNIQUE,
    nombre          VARCHAR(150) NOT NULL UNIQUE,
    sede            VARCHAR(100) NOT NULL,
    estado          BOOLEAN      NOT NULL DEFAULT TRUE,
    fecha_creacion  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- USUARIO
-- Profesionales, coordinadores y administradores (HU-05)
-- ============================================================
CREATE TABLE usuario (
    id_usuario          SERIAL       PRIMARY KEY,
    id_rol              INT          NOT NULL REFERENCES rol(id_rol),
    tipo_documento      VARCHAR(10)  NOT NULL
                        CHECK (tipo_documento IN ('CC','CE','TI','PAS')),
    numero_documento    VARCHAR(25)  NOT NULL UNIQUE,
    nombres             VARCHAR(100) NOT NULL,
    apellidos           VARCHAR(100) NOT NULL,
    correo_institucional VARCHAR(150) NOT NULL UNIQUE,
    telefono            VARCHAR(25),
    edad                SMALLINT,
    medio_comunicacion_preferido VARCHAR(30),
    programa_formacion  VARCHAR(180),
    ficha               VARCHAR(25),
    sede                VARCHAR(100),
    contacto_emergencia_nombre VARCHAR(150),
    contacto_emergencia_parentesco VARCHAR(50),
    contacto_emergencia_telefono VARCHAR(25),
    cargo_especialidad  VARCHAR(100),
    password_hash       VARCHAR(255) NOT NULL,
    activo              BOOLEAN      NOT NULL DEFAULT TRUE,
    fecha_creacion      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_usuario_edad
        CHECK (edad IS NULL OR edad BETWEEN 14 AND 100),
    CONSTRAINT chk_usuario_medio_comunicacion
        CHECK (medio_comunicacion_preferido IS NULL OR
               medio_comunicacion_preferido IN
               ('LLAMADA','WHATSAPP','CORREO','PRESENCIAL'))
);

CREATE INDEX idx_usuario_correo ON usuario(correo_institucional);
CREATE INDEX idx_usuario_rol    ON usuario(id_rol);

-- ============================================================
-- APRENDIZ
-- Base institucional de aprendices (HU-01, HU-02, PBI007)
-- Restricción: al menos correo o teléfono obligatorio
-- ============================================================
CREATE TABLE aprendiz (
    id_aprendiz                  SERIAL       PRIMARY KEY,
    id_coordinacion              INT          NOT NULL REFERENCES coordinacion(id_coordinacion),
    tipo_documento               VARCHAR(10)  NOT NULL
                                 CHECK (tipo_documento IN ('CC','TI','CE','PPT','PAS')),
    numero_documento             VARCHAR(25)  NOT NULL,
    nombres                      VARCHAR(100) NOT NULL,
    apellidos                    VARCHAR(100) NOT NULL,
    edad                         SMALLINT     NOT NULL CHECK (edad BETWEEN 14 AND 100),
    correo                       VARCHAR(150),
    telefono                     VARCHAR(25),
    medio_comunicacion_preferido VARCHAR(30)  NOT NULL
                                 CHECK (medio_comunicacion_preferido IN
                                        ('LLAMADA','WHATSAPP','CORREO','PRESENCIAL')),
    programa_formacion           VARCHAR(180) NOT NULL,
    ficha                        VARCHAR(25)  NOT NULL,
    sede                         VARCHAR(100) NOT NULL,
    contacto_emergencia_nombre   VARCHAR(150) NOT NULL,
    contacto_emergencia_parentesco VARCHAR(50) NOT NULL,
    contacto_emergencia_telefono VARCHAR(25)  NOT NULL,
    fecha_registro               TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_aprendiz_documento UNIQUE (tipo_documento, numero_documento),
    CONSTRAINT chk_aprendiz_contacto CHECK (correo IS NOT NULL OR telefono IS NOT NULL)
);

CREATE INDEX idx_aprendiz_nombre  ON aprendiz(apellidos, nombres);
CREATE INDEX idx_aprendiz_num_doc ON aprendiz(numero_documento);
CREATE INDEX idx_aprendiz_coord   ON aprendiz(id_coordinacion);

-- ============================================================
-- ATENCION
-- Registro de atención psicosocial inicial (HU-01, PBI008)
-- codigo_caso: consecutivo institucional (PSI-YYYY-NNNN)
-- ============================================================
CREATE TABLE atencion (
    id_atencion             SERIAL       PRIMARY KEY,
    codigo_caso             VARCHAR(25)  NOT NULL UNIQUE,
    id_aprendiz             INT          NOT NULL REFERENCES aprendiz(id_aprendiz),
    id_profesional_responsable INT       NOT NULL REFERENCES usuario(id_usuario),
    id_coordinacion         INT          NOT NULL REFERENCES coordinacion(id_coordinacion),
    fecha_atencion          TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ambito                  VARCHAR(20)  NOT NULL
                            CHECK (ambito IN ('ACADEMICO','PERSONAL')),
    nivel_prioridad         VARCHAR(15)  NOT NULL
                            CHECK (nivel_prioridad IN ('BAJA','MEDIA','ALTA','CRITICA')),
    motivo_consulta         TEXT         NOT NULL,
    observaciones           TEXT         NOT NULL,
    estado_caso             VARCHAR(25)  NOT NULL DEFAULT 'IDENTIFICADA'
                            CHECK (estado_caso IN (
                                'IDENTIFICADA','CONTACTADA','EN_SEGUIMIENTO',
                                'PENDIENTE_SEGUIMIENTO','CERRADA','REMITIDA')),
    fecha_creacion          TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_atencion_aprendiz    ON atencion(id_aprendiz);
CREATE INDEX idx_atencion_profesional ON atencion(id_profesional_responsable);
CREATE INDEX idx_atencion_coordinacion ON atencion(id_coordinacion);
CREATE INDEX idx_atencion_estado      ON atencion(estado_caso);
CREATE INDEX idx_atencion_fecha       ON atencion(fecha_atencion);

-- Trigger: actualiza fecha_actualizacion automáticamente
CREATE OR REPLACE FUNCTION fn_set_fecha_actualizacion()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.fecha_actualizacion = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_atencion_updated
    BEFORE UPDATE ON atencion
    FOR EACH ROW EXECUTE FUNCTION fn_set_fecha_actualizacion();

-- ============================================================
-- SEGUIMIENTO
-- Sesiones posteriores cronológicas (HU-03, PBI010, PA-03)
-- numero_sesion garantiza el orden; autoría independiente
-- ============================================================
CREATE TABLE seguimiento (
    id_seguimiento   SERIAL       PRIMARY KEY,
    id_atencion      INT          NOT NULL REFERENCES atencion(id_atencion) ON DELETE CASCADE,
    id_profesional   INT          NOT NULL REFERENCES usuario(id_usuario),
    numero_sesion    INT          NOT NULL CHECK (numero_sesion >= 1),
    fecha_seguimiento TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    tipo_intervencion VARCHAR(50) NOT NULL
                     CHECK (tipo_intervencion IN (
                         'SESION_INDIVIDUAL','ORIENTACION','CONTACTO_TELEFONICO',
                         'REMISION_EXTERNA','INASISTENCIA')),
    asistio_aprendiz BOOLEAN      NOT NULL DEFAULT TRUE,
    observaciones    TEXT         NOT NULL,
    estado_resultante VARCHAR(25) NOT NULL
                     CHECK (estado_resultante IN (
                         'IDENTIFICADA','CONTACTADA','EN_SEGUIMIENTO',
                         'PENDIENTE_SEGUIMIENTO','CERRADA','REMITIDA')),
    fecha_registro   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_seguimiento_orden UNIQUE (id_atencion, numero_sesion)
);

CREATE INDEX idx_seguimiento_atencion    ON seguimiento(id_atencion);
CREATE INDEX idx_seguimiento_profesional ON seguimiento(id_profesional);
CREATE INDEX idx_seguimiento_fecha       ON seguimiento(fecha_seguimiento);

-- ============================================================
-- CITACION_COMUNICACION
-- Borradores editables y envío confirmado (PBI009)
-- ============================================================
CREATE TABLE citacion_comunicacion (
    id_citacion       SERIAL       PRIMARY KEY,
    id_atencion       INT          NOT NULL REFERENCES atencion(id_atencion) ON DELETE CASCADE,
    id_profesional    INT          NOT NULL REFERENCES usuario(id_usuario),
    asunto            VARCHAR(150) NOT NULL,
    contenido_borrador TEXT        NOT NULL,
    estado_envio      VARCHAR(20)  NOT NULL DEFAULT 'BORRADOR'
                      CHECK (estado_envio IN ('BORRADOR','REALIZADA','CANCELADA')),
    canal_contacto    VARCHAR(30)
                      CHECK (canal_contacto IS NULL OR canal_contacto IN
                             ('CORREO','LLAMADA','WHATSAPP','PRESENCIAL')),
    correo_destino    VARCHAR(150),
    fecha_realizacion TIMESTAMP,
    fecha_creacion    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_citacion_atencion ON citacion_comunicacion(id_atencion);
CREATE INDEX idx_citacion_estado   ON citacion_comunicacion(estado_envio);

-- ============================================================
-- PROGRAMACION_SEGUIMIENTO
-- Agenda de próximas sesiones y detección de vencidos (PBI011)
-- ============================================================
CREATE TABLE programacion_seguimiento (
    id_programacion        SERIAL      PRIMARY KEY,
    id_atencion            INT         NOT NULL REFERENCES atencion(id_atencion) ON DELETE CASCADE,
    id_profesional_asignado INT        NOT NULL REFERENCES usuario(id_usuario),
    id_profesional_cierre  INT                  REFERENCES usuario(id_usuario),
    fecha_programada       TIMESTAMP   NOT NULL,
    estado_programacion    VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE'
                           CHECK (estado_programacion IN
                                  ('PENDIENTE','REALIZADA','VENCIDA','CANCELADA')),
    fecha_cierre           TIMESTAMP,
    resultado_cierre       TEXT,
    email_recordatorio_enviado BOOLEAN NOT NULL DEFAULT FALSE,
    fecha_creacion         TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_prog_atencion  ON programacion_seguimiento(id_atencion);
CREATE INDEX idx_prog_asignado  ON programacion_seguimiento(id_profesional_asignado);
CREATE INDEX idx_prog_fecha     ON programacion_seguimiento(fecha_programada)
    WHERE estado_programacion = 'PENDIENTE';

-- ============================================================
-- AGENDA DE CITAS
-- El profesional publica espacios concretos; cada solicitud pendiente
-- reserva el espacio hasta que se confirme, rechace o cancele.
-- ============================================================
CREATE TABLE disponibilidad_profesional (
    id_disponibilidad   SERIAL PRIMARY KEY,
    id_profesional      INT NOT NULL REFERENCES usuario(id_usuario),
    fecha_hora_inicio   TIMESTAMPTZ NOT NULL,
    fecha_hora_fin      TIMESTAMPTZ NOT NULL,
    activo              BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_creacion      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_disponibilidad_horario
        CHECK (fecha_hora_fin > fecha_hora_inicio)
);

CREATE INDEX idx_disponibilidad_profesional_inicio
    ON disponibilidad_profesional(id_profesional, fecha_hora_inicio);

CREATE TABLE solicitud_cita (
    id_solicitud       SERIAL PRIMARY KEY,
    id_aprendiz        INT NOT NULL REFERENCES usuario(id_usuario),
    id_profesional     INT NOT NULL REFERENCES usuario(id_usuario),
    id_disponibilidad  INT NOT NULL REFERENCES disponibilidad_profesional(id_disponibilidad),
    fecha_hora_inicio  TIMESTAMPTZ NOT NULL,
    fecha_hora_fin     TIMESTAMPTZ NOT NULL,
    motivo             TEXT NOT NULL,
    telefono           VARCHAR(25) NOT NULL,
    programa_formacion VARCHAR(180) NOT NULL,
    ficha              VARCHAR(25) NOT NULL,
    estado             VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE'
                       CHECK (estado IN ('PENDIENTE','CONFIRMADA','RECHAZADA','CANCELADA')),
    fecha_solicitud    TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_respuesta    TIMESTAMPTZ
);

CREATE INDEX idx_solicitud_cita_aprendiz
    ON solicitud_cita(id_aprendiz, fecha_solicitud);
CREATE INDEX idx_solicitud_cita_profesional
    ON solicitud_cita(id_profesional, estado);

CREATE TABLE apunte_cita (
    id_apunte       SERIAL PRIMARY KEY,
    id_solicitud    INT NOT NULL REFERENCES solicitud_cita(id_solicitud) ON DELETE CASCADE,
    id_profesional  INT NOT NULL REFERENCES usuario(id_usuario),
    contenido       TEXT NOT NULL CHECK (length(trim(contenido)) > 0),
    fecha_registro  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_apunte_cita_solicitud_fecha
    ON apunte_cita(id_solicitud, fecha_registro);

-- ============================================================
-- AUDITORIA
-- Bitácora inmutable con snapshots JSON (HU-05, PA-05)
-- ============================================================
CREATE TABLE auditoria (
    id_auditoria         BIGSERIAL    PRIMARY KEY,
    id_usuario           INT                   REFERENCES usuario(id_usuario) ON DELETE SET NULL,
    entidad_afectada     VARCHAR(60)  NOT NULL,
    id_registro_afectado VARCHAR(50)  NOT NULL,
    accion               VARCHAR(30)  NOT NULL
                         CHECK (accion IN (
                             'INSERT','UPDATE','DELETE',
                             'SELECT_HISTORIAL','ACCESO_DENEGADO',
                             'EXPORTACION','LOGIN','LOGOUT','EMAIL_ENVIADO')),
    datos_anteriores     JSONB,
    datos_nuevos         JSONB,
    ip_origen            VARCHAR(45),
    user_agent           TEXT,
    fecha_evento         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_auditoria_fecha   ON auditoria(fecha_evento DESC);
CREATE INDEX idx_auditoria_usuario ON auditoria(id_usuario);
CREATE INDEX idx_auditoria_accion  ON auditoria(accion);
CREATE INDEX idx_auditoria_entidad ON auditoria(entidad_afectada, id_registro_afectado);

-- ============================================================
-- DATOS SEMILLA
-- ============================================================

INSERT INTO rol (nombre, descripcion) VALUES
    ('ADMINISTRADOR',
     'Gestiona perfiles, roles y permisos. Único rol con capacidad de editar datos de todos los demás usuarios y registros.'),
    ('COORDINADOR',
     'Consulta indicadores agregados y estadísticas. Sin acceso a notas clínicas individuales.'),
    ('PROFESIONAL_PSICOSOCIAL',
     'Registra atenciones, seguimientos y citaciones. Acceso restringido a sus propios casos y al área de Bienestar.'),
    ('APRENDIZ',
     'Cuenta personal de aprendiz. Sin acceso a información clínica ni administrativa.');

INSERT INTO coordinacion (codigo, nombre, sede, estado) VALUES
    ('COORD-01', 'Coordinación Académica',           'Centro Principal', TRUE),
    ('COORD-02', 'Coordinación de Formación',         'Centro Principal', TRUE),
    ('COORD-03', 'Coordinación Administrativa',       'Centro Principal', TRUE),
    ('COORD-04', 'Coordinación de Bienestar',         'Centro Principal', TRUE),
    ('COORD-05', 'Coordinación de Gestión Empresarial','Centro Principal', TRUE);

-- Nota: insertar usuario administrador inicial con contraseña hasheada (bcrypt)
-- Reemplazar el hash antes de usar en producción:
-- INSERT INTO usuario (id_rol, tipo_documento, numero_documento, nombres, apellidos,
--     correo_institucional, password_hash)
-- VALUES (1, 'CC', '0000000001', 'Admin', 'Sistema', 'admin@sena.edu.co',
--     '$2b$12$PLACEHOLDER_REEMPLAZAR_HASH');
