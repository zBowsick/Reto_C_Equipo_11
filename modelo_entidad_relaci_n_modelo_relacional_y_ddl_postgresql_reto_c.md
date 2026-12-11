# Modelo Entidad-Relación (MER) y Modelo Relacional (MR) — Reto C

**Motor de Base de Datos:** PostgreSQL 15+  
**Alcance:**
1. **Módulo A — Atenciones Psicosociales (`HU-01` a `HU-05` y `PA-01` a `PA-06`)**
2. **Módulo B — Prospectos y Mesas Sectoriales (`PBI007` a `PBI012`)**
3. **Capa Transversal — Seguridad, Roles, Catálogos Paramétricos y Auditoría**

---

## 1. Decisiones Clave de Modelado

* **Asociación directa de Coordinación (`coordinaciones`):** Se vincula directamente con `aprendices` (coordinación académica actual del aprendiz) y con `atenciones` (coordinación vigente al momento de registrar la atención), permitiendo reportes históricos exactos por coordinación y período (`HU-04`).
* **Tablas paramétricas independientes:** Se modelan catálogos separados para `motivos_consulta` (*Académico, Familiar, Económico, Salud Mental, Convivencia, Vocacional*), `tipos_documento`, `mesas_sectoriales` y `tipos_entidad`.
* **Reglas de integridad estrictas en PostgreSQL:**
  * Restricción única case-insensitive `UNIQUE (LOWER(nombre_organizacion), LOWER(pais))` para detectar y evitar organizaciones duplicadas (`PBI007`).
  * Restricción `CHECK` en `contactos_organizacion` que exige al menos un medio de contacto (`correo_electronico`, `telefono` u `otro_medio`) (`PBI007`).
  * Restricción `CHECK` en `comunicaciones_acercamiento` que impide marcar una comunicación como enviada sin confirmación explícita del usuario (`confirmado_por_usuario = TRUE`), fecha y canal (`PBI009`).
  * Integridad referencial `ON DELETE RESTRICT` en atenciones, seguimientos y auditoría para garantizar trazabilidad e inmutabilidad institucional (`HU-01`, `HU-03`, `HU-05`).

---

## 2. Diagrama Entidad-Relación (Mermaid ER)

```mermaid
erDiagram
    ROLES ||--o{ USUARIOS : "asigna"
    COORDINACIONES ||--o{ USUARIOS : "adscribe"
    USUARIOS ||--o{ AUDITORIA_ACCESOS : "genera"

    TIPOS_DOCUMENTO ||--o{ APRENDICES : "clasifica"
    COORDINACIONES ||--o{ APRENDICES : "pertenece"
    APRENDICES ||--o{ ATENCIONES : "recibe"
    USUARIOS ||--o{ ATENCIONES : "atiende"
    COORDINACIONES ||--o{ ATENCIONES : "registra_en"
    MOTIVOS_CONSULTA ||--o{ ATENCIONES : "categoriza"
    ATENCIONES ||--o{ SEGUIMIENTOS : "continua_con"
    USUARIOS ||--o{ SEGUIMIENTOS : "documenta"

    MESAS_SECTORIALES ||--o{ ORGANIZACIONES : "agrupa"
    TIPOS_ENTIDAD ||--o{ ORGANIZACIONES : "clasifica"
    USUARIOS ||--o{ ORGANIZACIONES : "registra"
    ORGANIZACIONES ||--|{ CONTACTOS_ORGANIZACION : "tiene"
    ORGANIZACIONES ||--o{ COMUNICACIONES_ACERCAMIENTO : "recibe"
    USUARIOS ||--o{ COMUNICACIONES_ACERCAMIENTO : "prepara"
    ORGANIZACIONES ||--o{ GESTIONES_SEGUIMIENTO_ORG : "registra"
    USUARIOS ||--o{ GESTIONES_SEGUIMIENTO_ORG : "ejecuta"
    ORGANIZACIONES ||--o{ PROGRAMACION_CONTACTOS : "programa"
    USUARIOS ||--o{ PROGRAMACION_CONTACTOS : "responsable"

    ROLES {
        serial id_rol PK
        varchar nombre_rol UK
        text descripcion
        boolean activo
    }

    COORDINACIONES {
        serial id_coordinacion PK
        varchar codigo UK
        varchar nombre_coordinacion
        boolean activa
    }

    USUARIOS {
        serial id_usuario PK
        int id_rol FK
        int id_coordinacion FK
        varchar numero_documento UK
        varchar nombres
        varchar apellidos
        varchar correo_institucional UK
        text password_hash
        boolean activo
    }

    AUDITORIA_ACCESOS {
        bigserial id_auditoria PK
        int id_usuario FK
        varchar accion
        varchar tabla_afectada
        bigint id_registro_afectado
        text detalle_evento
        varchar ip_origen
        timestamptz fecha_hora
    }

    TIPOS_DOCUMENTO {
        serial id_tipo_documento PK
        varchar codigo UK
        varchar nombre
        boolean activo
    }

    APRENDICES {
        serial id_aprendiz PK
        int id_tipo_documento FK
        int id_coordinacion FK
        varchar numero_documento UK
        varchar nombres
        varchar apellidos
        varchar correo
        varchar telefono
        varchar ficha_formacion
        varchar programa_formacion
        varchar estado
    }

    MOTIVOS_CONSULTA {
        serial id_motivo PK
        varchar codigo UK
        varchar nombre_motivo
        text descripcion
        boolean activo
    }

    ATENCIONES {
        serial id_atencion PK
        int id_aprendiz FK
        int id_profesional FK
        int id_coordinacion FK
        int id_motivo FK
        date fecha_atencion
        time hora_atencion
        text motivo_detalle
        text observaciones
        varchar estado_caso
    }

    SEGUIMIENTOS {
        serial id_seguimiento PK
        int id_atencion FK
        int id_profesional FK
        int numero_sesion
        date fecha_seguimiento
        text observaciones_sesion
        text acuerdos_compromisos
    }

    MESAS_SECTORIALES {
        serial id_mesa PK
        varchar codigo UK
        varchar nombre_mesa
        varchar sector_economico
        boolean activa
    }

    TIPOS_ENTIDAD {
        serial id_tipo_entidad PK
        varchar nombre_tipo UK
        text descripcion
        boolean activo
    }

    ORGANIZACIONES {
        serial id_organizacion PK
        int id_mesa FK
        int id_tipo_entidad FK
        int id_usuario_registro FK
        varchar nombre_organizacion
        varchar pais
        varchar ambito
        varchar pertinencia
        varchar estado_vinculacion
        boolean pendiente_respuesta
    }

    CONTACTOS_ORGANIZACION {
        serial id_contacto PK
        int id_organizacion FK
        varchar nombre_contacto
        varchar cargo
        varchar correo_electronico
        varchar telefono
        varchar otro_medio
        boolean es_principal
    }

    COMUNICACIONES_ACERCAMIENTO {
        serial id_comunicacion PK
        int id_organizacion FK
        int id_usuario_autor FK
        varchar asunto
        text cuerpo_borrador
        varchar canal_envio
        varchar estado_envio
        boolean confirmado_por_usuario
        timestamptz fecha_envio_realizado
    }

    GESTIONES_SEGUIMIENTO_ORG {
        serial id_gestion PK
        int id_organizacion FK
        int id_responsable FK
        date fecha_gestion
        varchar tipo_gestion
        varchar estado_resultante
        text observacion
    }

    PROGRAMACION_CONTACTOS {
        serial id_programacion PK
        int id_organizacion FK
        int id_responsable FK
        date fecha_programada
        varchar objetivo_contacto
        varchar estado_tarea
        timestamptz fecha_cierre
        text resultado_cierre
    }
```

---

## 3. Esquema Relacional (Notación Formal)

* **roles**(`id_rol` PK, `nombre_rol` UQ, `descripcion`, `activo`)
* **coordinaciones**(`id_coordinacion` PK, `codigo` UQ, `nombre_coordinacion`, `activa`)
* **usuarios**(`id_usuario` PK, `id_rol` FK, `id_coordinacion` FK, `tipo_documento`, `numero_documento` UQ, `nombres`, `apellidos`, `correo_institucional` UQ, `password_hash`, `activo`, `created_at`, `updated_at`)
* **auditoria_accesos**(`id_auditoria` PK, `id_usuario` FK, `accion`, `tabla_afectada`, `id_registro_afectado`, `detalle_evento`, `ip_origen`, `fecha_hora`)
* **tipos_documento**(`id_tipo_documento` PK, `codigo` UQ, `nombre`, `activo`)
* **aprendices**(`id_aprendiz` PK, `id_tipo_documento` FK, `id_coordinacion` FK, `numero_documento` UQ, `nombres`, `apellidos`, `correo`, `telefono`, `ficha_formacion`, `programa_formacion`, `estado`, `created_at`)
* **motivos_consulta**(`id_motivo` PK, `codigo` UQ, `nombre_motivo`, `descripcion`, `activo`)
* **atenciones**(`id_atencion` PK, `id_aprendiz` FK, `id_profesional` FK, `id_coordinacion` FK, `id_motivo` FK, `fecha_atencion`, `hora_atencion`, `motivo_detalle`, `observaciones`, `estado_caso`, `created_at`, `updated_at`)
* **seguimientos**(`id_seguimiento` PK, `id_atencion` FK, `id_profesional` FK, `numero_sesion`, `fecha_seguimiento`, `observaciones_sesion`, `acuerdos_compromisos`, `created_at`)
* **mesas_sectoriales**(`id_mesa` PK, `codigo` UQ, `nombre_mesa`, `sector_economico`, `activa`)
* **tipos_entidad**(`id_tipo_entidad` PK, `nombre_tipo` UQ, `descripcion`, `activo`)
* **organizaciones**(`id_organizacion` PK, `id_mesa` FK, `id_tipo_entidad` FK, `id_usuario_registro` FK, `nombre_organizacion`, `pais`, `ambito`, `pertinencia`, `estado_vinculacion`, `pendiente_respuesta`, `observaciones_generales`, `created_at`, `updated_at`)
* **contactos_organizacion**(`id_contacto` PK, `id_organizacion` FK, `nombre_contacto`, `cargo`, `correo_electronico`, `telefono`, `otro_medio`, `es_principal`, `activo`)
* **comunicaciones_acercamiento**(`id_comunicacion` PK, `id_organizacion` FK, `id_usuario_autor` FK, `asunto`, `cuerpo_borrador`, `canal_envio`, `estado_envio`, `confirmado_por_usuario`, `fecha_envio_realizado`, `created_at`)
* **gestiones_seguimiento_org**(`id_gestion` PK, `id_organizacion` FK, `id_responsable` FK, `fecha_gestion`, `tipo_gestion`, `estado_resultante`, `observacion`, `created_at`)
* **programacion_contactos**(`id_programacion` PK, `id_organizacion` FK, `id_responsable` FK, `fecha_programada`, `objetivo_contacto`, `estado_tarea`, `fecha_cierre`, `resultado_cierre`, `created_at`)

---

## 4. Script DDL Completo en PostgreSQL

```sql
-- ============================================================================
-- PROYECTO RETO C: Sistema de Atenciones Psicosociales y Mesas Sectoriales
-- Motor: PostgreSQL 15+
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. CAPA TRANSVERSAL: ROLES, COORDINACIONES, USUARIOS Y AUDITORÍA (HU-05)
-- ----------------------------------------------------------------------------

CREATE TABLE roles (
    id_rol SERIAL PRIMARY KEY,
    nombre_rol VARCHAR(50) NOT NULL UNIQUE,
    descripcion TEXT,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE coordinaciones (
    id_coordinacion SERIAL PRIMARY KEY,
    codigo VARCHAR(20) NOT NULL UNIQUE,
    nombre_coordinacion VARCHAR(120) NOT NULL,
    activa BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE usuarios (
    id_usuario SERIAL PRIMARY KEY,
    id_rol INTEGER NOT NULL REFERENCES roles(id_rol) ON UPDATE CASCADE ON DELETE RESTRICT,
    id_coordinacion INTEGER REFERENCES coordinaciones(id_coordinacion) ON UPDATE CASCADE ON DELETE SET NULL,
    tipo_documento VARCHAR(10) NOT NULL DEFAULT 'CC',
    numero_documento VARCHAR(25) NOT NULL UNIQUE,
    nombres VARCHAR(100) NOT NULL,
    apellidos VARCHAR(100) NOT NULL,
    correo_institucional VARCHAR(120) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE auditoria_accesos (
    id_auditoria BIGSERIAL PRIMARY KEY,
    id_usuario INTEGER REFERENCES usuarios(id_usuario) ON UPDATE CASCADE ON DELETE SET NULL,
    accion VARCHAR(50) NOT NULL,
    tabla_afectada VARCHAR(60) NOT NULL,
    id_registro_afectado BIGINT,
    detalle_evento TEXT,
    ip_origen VARCHAR(45),
    fecha_hora TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_auditoria_usuario_fecha ON auditoria_accesos(id_usuario, fecha_hora DESC);

-- ----------------------------------------------------------------------------
-- 2. MÓDULO A: ATENCIONES PSICOSOCIALES (HU-01 A HU-04)
-- ----------------------------------------------------------------------------

CREATE TABLE tipos_documento (
    id_tipo_documento SERIAL PRIMARY KEY,
    codigo VARCHAR(10) NOT NULL UNIQUE,
    nombre VARCHAR(60) NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE aprendices (
    id_aprendiz SERIAL PRIMARY KEY,
    id_tipo_documento INTEGER NOT NULL REFERENCES tipos_documento(id_tipo_documento) ON UPDATE CASCADE ON DELETE RESTRICT,
    id_coordinacion INTEGER NOT NULL REFERENCES coordinaciones(id_coordinacion) ON UPDATE CASCADE ON DELETE RESTRICT,
    numero_documento VARCHAR(25) NOT NULL,
    nombres VARCHAR(100) NOT NULL,
    apellidos VARCHAR(100) NOT NULL,
    correo VARCHAR(120),
    telefono VARCHAR(30),
    ficha_formacion VARCHAR(30) NOT NULL,
    programa_formacion VARCHAR(150) NOT NULL,
    estado VARCHAR(25) NOT NULL DEFAULT 'EN_FORMACION',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_aprendiz_documento UNIQUE (id_tipo_documento, numero_documento)
);

CREATE INDEX idx_aprendices_num_doc ON aprendices(numero_documento);
CREATE INDEX idx_aprendices_nombre ON aprendices(LOWER(nombres), LOWER(apellidos));
CREATE INDEX idx_aprendices_coordinacion ON aprendices(id_coordinacion);

CREATE TABLE motivos_consulta (
    id_motivo SERIAL PRIMARY KEY,
    codigo VARCHAR(20) NOT NULL UNIQUE,
    nombre_motivo VARCHAR(80) NOT NULL,
    descripcion TEXT,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE atenciones (
    id_atencion SERIAL PRIMARY KEY,
    id_aprendiz INTEGER NOT NULL REFERENCES aprendices(id_aprendiz) ON UPDATE CASCADE ON DELETE RESTRICT,
    id_profesional INTEGER NOT NULL REFERENCES usuarios(id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT,
    id_coordinacion INTEGER NOT NULL REFERENCES coordinaciones(id_coordinacion) ON UPDATE CASCADE ON DELETE RESTRICT,
    id_motivo INTEGER NOT NULL REFERENCES motivos_consulta(id_motivo) ON UPDATE CASCADE ON DELETE RESTRICT,
    fecha_atencion DATE NOT NULL DEFAULT CURRENT_DATE,
    hora_atencion TIME NOT NULL DEFAULT CURRENT_TIME,
    motivo_detalle TEXT NOT NULL,
    observaciones TEXT NOT NULL,
    estado_caso VARCHAR(25) NOT NULL DEFAULT 'ABIERTA'
        CHECK (estado_caso IN ('ABIERTA', 'EN_SEGUIMIENTO', 'CERRADA', 'REMITIDA')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_atenciones_aprendiz ON atenciones(id_aprendiz, fecha_atencion DESC);
CREATE INDEX idx_atenciones_profesional ON atenciones(id_profesional, fecha_atencion);
CREATE INDEX idx_atenciones_coordinacion_fecha ON atenciones(id_coordinacion, fecha_atencion);

CREATE TABLE seguimientos (
    id_seguimiento SERIAL PRIMARY KEY,
    id_atencion INTEGER NOT NULL REFERENCES atenciones(id_atencion) ON UPDATE CASCADE ON DELETE RESTRICT,
    id_profesional INTEGER NOT NULL REFERENCES usuarios(id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT,
    numero_sesion INTEGER NOT NULL CHECK (numero_sesion >= 1),
    fecha_seguimiento DATE NOT NULL DEFAULT CURRENT_DATE,
    observaciones_sesion TEXT NOT NULL,
    acuerdos_compromisos TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_atencion_sesion UNIQUE (id_atencion, numero_sesion)
);

CREATE INDEX idx_seguimientos_atencion_cronologico ON seguimientos(id_atencion, fecha_seguimiento ASC, numero_sesion ASC);

-- ----------------------------------------------------------------------------
-- 3. MÓDULO B: PROSPECTOS Y MESAS SECTORIALES (PBI007 A PBI012)
-- ----------------------------------------------------------------------------

CREATE TABLE mesas_sectoriales (
    id_mesa SERIAL PRIMARY KEY,
    codigo VARCHAR(20) NOT NULL UNIQUE,
    nombre_mesa VARCHAR(120) NOT NULL,
    sector_economico VARCHAR(100),
    activa BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE tipos_entidad (
    id_tipo_entidad SERIAL PRIMARY KEY,
    nombre_tipo VARCHAR(80) NOT NULL UNIQUE,
    descripcion TEXT,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE organizaciones (
    id_organizacion SERIAL PRIMARY KEY,
    id_mesa INTEGER NOT NULL REFERENCES mesas_sectoriales(id_mesa) ON UPDATE CASCADE ON DELETE RESTRICT,
    id_tipo_entidad INTEGER NOT NULL REFERENCES tipos_entidad(id_tipo_entidad) ON UPDATE CASCADE ON DELETE RESTRICT,
    id_usuario_registro INTEGER NOT NULL REFERENCES usuarios(id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT,
    nombre_organizacion VARCHAR(150) NOT NULL,
    pais VARCHAR(80) NOT NULL,
    ambito VARCHAR(20) NOT NULL DEFAULT 'NACIONAL'
        CHECK (ambito IN ('NACIONAL', 'INTERNACIONAL')),
    pertinencia VARCHAR(20) NOT NULL DEFAULT 'MEDIA'
        CHECK (pertinencia IN ('ALTA', 'MEDIA', 'BAJA')),
    estado_vinculacion VARCHAR(25) NOT NULL DEFAULT 'IDENTIFICADA'
        CHECK (estado_vinculacion IN ('IDENTIFICADA', 'CONTACTADA', 'CON_RESPUESTA', 'VINCULADA')),
    pendiente_respuesta BOOLEAN NOT NULL DEFAULT FALSE,
    observaciones_generales TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índice único funcional para advertir/evitar duplicados por nombre y país (PBI007)
CREATE UNIQUE INDEX uq_organizacion_nombre_pais ON organizaciones (LOWER(TRIM(nombre_organizacion)), LOWER(TRIM(pais)));
CREATE INDEX idx_organizaciones_mesa_estado ON organizaciones(id_mesa, estado_vinculacion);

CREATE TABLE contactos_organizacion (
    id_contacto SERIAL PRIMARY KEY,
    id_organizacion INTEGER NOT NULL REFERENCES organizaciones(id_organizacion) ON UPDATE CASCADE ON DELETE CASCADE,
    nombre_contacto VARCHAR(120) NOT NULL,
    cargo VARCHAR(100),
    correo_electronico VARCHAR(120),
    telefono VARCHAR(40),
    otro_medio VARCHAR(120),
    es_principal BOOLEAN NOT NULL DEFAULT TRUE,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    -- Exige al menos un medio de comunicación (PBI007)
    CONSTRAINT chk_al_menos_un_medio_contacto CHECK (
        NULLIF(TRIM(correo_electronico), '') IS NOT NULL OR
        NULLIF(TRIM(telefono), '') IS NOT NULL OR
        NULLIF(TRIM(otro_medio), '') IS NOT NULL
    )
);

CREATE TABLE comunicaciones_acercamiento (
    id_comunicacion SERIAL PRIMARY KEY,
    id_organizacion INTEGER NOT NULL REFERENCES organizaciones(id_organizacion) ON UPDATE CASCADE ON DELETE RESTRICT,
    id_usuario_autor INTEGER NOT NULL REFERENCES usuarios(id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT,
    asunto VARCHAR(200) NOT NULL,
    cuerpo_borrador TEXT NOT NULL,
    canal_envio VARCHAR(40),
    estado_envio VARCHAR(20) NOT NULL DEFAULT 'BORRADOR'
        CHECK (estado_envio IN ('BORRADOR', 'REVISADO', 'REALIZADO')),
    confirmado_por_usuario BOOLEAN NOT NULL DEFAULT FALSE,
    fecha_envio_realizado TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    -- No se marca como realizada sin acción explícita, fecha y canal (PBI009)
    CONSTRAINT chk_confirmacion_envio CHECK (
        estado_envio <> 'REALIZADO' OR (
            confirmado_por_usuario = TRUE AND
            fecha_envio_realizado IS NOT NULL AND
            NULLIF(TRIM(canal_envio), '') IS NOT NULL
        )
    )
);

CREATE TABLE gestiones_seguimiento_org (
    id_gestion SERIAL PRIMARY KEY,
    id_organizacion INTEGER NOT NULL REFERENCES organizaciones(id_organizacion) ON UPDATE CASCADE ON DELETE RESTRICT,
    id_responsable INTEGER NOT NULL REFERENCES usuarios(id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT,
    fecha_gestion DATE NOT NULL DEFAULT CURRENT_DATE,
    tipo_gestion VARCHAR(50) NOT NULL,
    estado_resultante VARCHAR(25) NOT NULL
        CHECK (estado_resultante IN ('IDENTIFICADA', 'CONTACTADA', 'CON_RESPUESTA', 'VINCULADA')),
    observacion TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_gestiones_org_historial ON gestiones_seguimiento_org(id_organizacion, fecha_gestion DESC);

CREATE TABLE programacion_contactos (
    id_programacion SERIAL PRIMARY KEY,
    id_organizacion INTEGER NOT NULL REFERENCES organizaciones(id_organizacion) ON UPDATE CASCADE ON DELETE RESTRICT,
    id_responsable INTEGER NOT NULL REFERENCES usuarios(id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT,
    fecha_programada DATE NOT NULL,
    objetivo_contacto VARCHAR(200) NOT NULL,
    estado_tarea VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE'
        CHECK (estado_tarea IN ('PENDIENTE', 'REALIZADO', 'CANCELADO')),
    fecha_cierre TIMESTAMPTZ,
    resultado_cierre TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_cierre_tarea_contacto CHECK (
        estado_tarea <> 'REALIZADO' OR (fecha_cierre IS NOT NULL AND NULLIF(TRIM(resultado_cierre), '') IS NOT NULL)
    )
);

-- ----------------------------------------------------------------------------
-- 4. DATOS SEMILLA PARAMÉTRICOS INICIALES
-- ----------------------------------------------------------------------------

INSERT INTO roles (nombre_rol, descripcion) VALUES
('ADMINISTRADOR', 'Gestión de perfiles, permisos y consulta de bitácora de auditoría'),
('COORDINADOR', 'Consulta de indicadores de gestión, cobertura y reportes consolidados'),
('PROFESIONAL_PSICOSOCIAL', 'Registro de atenciones, consulta de antecedentes y seguimientos'),
('FACILITADOR_MESA', 'Registro de organizaciones prospecto, comunicaciones y seguimientos de mesa'),
('METODOLOGO', 'Categorización de organizaciones por ámbito, pertinencia y mesa sectorial');

INSERT INTO tipos_documento (codigo, nombre) VALUES
('CC', 'Cédula de Ciudadanía'),
('TI', 'Tarjeta de Identidad'),
('CE', 'Cédula de Extranjería'),
('PPT', 'Permiso por Protección Temporal'),
('PAS', 'Pasaporte');

INSERT INTO motivos_consulta (codigo, nombre_motivo, descripcion) VALUES
('ACAD', 'Académico', 'Dificultades de rendimiento, adaptación curricular o deserción'),
('FAMI', 'Familiar', 'Conflictos familiares, duelo o dinámicas del hogar'),
('ECON', 'Económico', 'Vulnerabilidad socioeconómica, transporte o sostenimiento'),
('SMEN', 'Salud Mental', 'Ansiedad, estrés, estado de ánimo o crisis emocional'),
('CONV', 'Convivencia', 'Relaciones interpersonales en ambiente de formación'),
('VOCA', 'Vocacional', 'Orientación ocupacional y proyecto de vida');

INSERT INTO tipos_entidad (nombre_tipo, descripcion) VALUES
('Empresa Privada', 'Organización del sector productivo privado'),
('Gremio / Asociación', 'Entidad gremial o cámara sectorial'),
('Entidad Pública', 'Organismo gubernamental o estatal'),
('Institución Educativa', 'Universidad, centro de investigación o academia'),
('ONG / Fundación', 'Organización sin ánimo de lucro');

-- ----------------------------------------------------------------------------
-- 5. VISTAS DE INDICADORES (HU-04 y PBI012)
-- ----------------------------------------------------------------------------

CREATE VIEW vw_indicadores_psicosociales AS
SELECT
    a.id_coordinacion,
    c.nombre_coordinacion,
    a.id_profesional,
    (u.nombres || ' ' || u.apellidos) AS profesional_responsable,
    a.id_motivo,
    m.nombre_motivo,
    DATE_TRUNC('month', a.fecha_atencion)::DATE AS periodo_mes,
    COUNT(a.id_atencion) AS total_atenciones,
    COUNT(DISTINCT a.id_aprendiz) AS total_aprendices_unicos
FROM atenciones a
JOIN coordinaciones c ON c.id_coordinacion = a.id_coordinacion
JOIN usuarios u ON u.id_usuario = a.id_profesional
JOIN motivos_consulta m ON m.id_motivo = a.id_motivo
GROUP BY a.id_coordinacion, c.nombre_coordinacion, a.id_profesional, u.nombres, u.apellidos, a.id_motivo, m.nombre_motivo, DATE_TRUNC('month', a.fecha_atencion);

CREATE VIEW vw_indicadores_mesas_sectoriales AS
SELECT
    o.id_mesa,
    ms.nombre_mesa,
    DATE_TRUNC('month', o.created_at)::DATE AS periodo_mes,
    COUNT(*) FILTER (WHERE o.estado_vinculacion = 'IDENTIFICADA') AS total_identificadas,
    COUNT(*) FILTER (WHERE o.estado_vinculacion = 'CONTACTADA') AS total_contactadas,
    COUNT(*) FILTER (WHERE o.estado_vinculacion = 'CON_RESPUESTA') AS total_con_respuesta,
    COUNT(*) FILTER (WHERE o.estado_vinculacion = 'CONTACTADA' AND o.pendiente_respuesta = TRUE) AS total_sin_respuesta,
    COUNT(*) FILTER (WHERE o.estado_vinculacion = 'VINCULADA') AS total_vinculadas
FROM organizaciones o
JOIN mesas_sectoriales ms ON ms.id_mesa = o.id_mesa
GROUP BY o.id_mesa, ms.nombre_mesa, DATE_TRUNC('month', o.created_at);

COMMIT;
```