Especificación de Datos: Modelo Entidad-Relación (MER) y Modelo Relacional (MR)

Proyecto: RETO C — Sistema de Consolidado y Seguimiento de Atenciones Psicosociales

Enfoque: Spec-Driven Development (SDD)

1. Alcance y Decisiones de Especificación

Esta especificación modela de forma integral el Sistema de Consolidado y Seguimiento de Atenciones Psicosociales, unificando las Historias de Usuario (HU-01 a HU-05), el Product Backlog (PB1007 a PBI012) y las Pruebas de Aceptación (PA-01 a PA-06):

Base Institucional de Aprendices y Prevención de Duplicados (HU-01, HU-02, PB1007): Se registran tipo y número de documento con restricción única compuesta (tipo_documento, numero_documento) para alertar duplicados, nombre completo, edad, correo, teléfono, medio_comunicacion_preferido (exigiendo al menos un medio de contacto), programa de formación, ficha, sede, coordinación y contacto de emergencia.

Trazabilidad de Coordinación y Categorización de Casos (HU-01, HU-04, PB1008): La coordinación académica se asocia al APRENDIZ y se congela en cada ATENCION_INICIAL para conservar reportes históricos exactos. Cada atención clasifica motivo_consulta (texto libre), ambito (ACADEMICO o PERSONAL) y nivel_prioridad (BAJA, MEDIA, ALTA, CRITICA).

Preparación de Citaciones y Comunicaciones (PB1009): La entidad CITACION_COMUNICACION almacena borradores editables generados con el nombre del aprendiz y la coordinación. Ninguna comunicación se envía automáticamente; al marcarse como REALIZADA, registra obligatoriamente fecha y canal.

Seguimientos Cronológicos, Estados y Agenda Próxima (HU-03, PBI010, PBI011, PBI012): Los casos manejan estados IDENTIFICADA, CONTACTADA, EN_SEGUIMIENTO, PENDIENTE_SEGUIMIENTO (por ejemplo, cuando un aprendiz citado no asiste), CERRADA y REMITIDO. Cada SEGUIMIENTO registra tipo_intervencion, orden cronológico y autoría independiente del profesional. PROGRAMACION_SEGUIMIENTO gestiona las próximas sesiones, identifica visualmente las vencidas y guarda fecha y resultado al cierre.

Control de Acceso Unirrol y Auditoría con Instantáneas (HU-05, PA-05): Cada usuario posee un único rol (ADMINISTRADOR, COORDINADOR, PROFESIONAL_PSICOSOCIAL). Toda acción relevante o acceso denegado registra usuario, acción, entidad afectada y las instantáneas datos_antes y datos_despues en formato JSON.

2. Modelo Entidad-Relación (MER)

erDiagram
    ROL ||--o{ USUARIO : "asigna (1:N)"
    USUARIO ||--o{ REGISTRO_AUDITORIA : "genera (1:N)"
    COORDINACION ||--o{ APRENDIZ : "agrupa (1:N)"
    COORDINACION ||--o{ ATENCION_INICIAL : "registra_en (1:N)"
    APRENDIZ ||--o{ ATENCION_INICIAL : "recibe (1:N)"
    APRENDIZ ||--o{ CITACION_COMUNICACION : "destinatario (1:N)"
    ATENCION_INICIAL ||--o{ CITACION_COMUNICACION : "origina (0..1:N)"
    USUARIO ||--o{ CITACION_COMUNICACION : "prepara (1:N)"
    USUARIO ||--o{ ATENCION_INICIAL : "atiende_inicialmente (1:N)"
    ATENCION_INICIAL ||--o{ SEGUIMIENTO : "tiene (1:N)"
    USUARIO ||--o{ SEGUIMIENTO : "documenta (1:N)"
    ATENCION_INICIAL ||--o{ PROGRAMACION_SEGUIMIENTO : "agenda (1:N)"
    USUARIO ||--o{ PROGRAMACION_SEGUIMIENTO : "responsable_cita (1:N)"

    ROL {
        int id_rol PK
        varchar codigo UK
        varchar nombre
        varchar descripcion
    }

    COORDINACION {
        int id_coordinacion PK
        varchar nombre UK
        varchar sede
        boolean activa
    }

    USUARIO {
        int id_usuario PK
        int id_rol FK
        varchar tipo_documento
        varchar numero_documento UK
        varchar nombre_completo
        varchar correo UK
        varchar telefono
        varchar password_hash
        boolean activo
        timestamp fecha_creacion
    }

    APRENDIZ {
        int id_aprendiz PK
        int id_coordinacion FK
        varchar tipo_documento
        varchar numero_documento
        varchar nombre_completo
        smallint edad
        varchar correo
        varchar telefono
        varchar medio_comunicacion_preferido
        varchar programa_formacion
        varchar numero_ficha
        varchar sede
        varchar contacto_emergencia_nombre
        varchar contacto_emergencia_parentesco
        varchar contacto_emergencia_telefono
        timestamp fecha_registro
    }

    ATENCION_INICIAL {
        int id_atencion PK
        int id_aprendiz FK
        int id_profesional FK
        int id_coordinacion FK
        timestamp fecha_atencion
        text motivo_consulta
        varchar ambito
        varchar nivel_prioridad
        text observaciones
        varchar estado_caso
        timestamp fecha_creacion
        timestamp fecha_actualizacion
    }

    SEGUIMIENTO {
        int id_seguimiento PK
        int id_atencion FK
        int id_profesional FK
        int numero_sesion
        varchar tipo_intervencion
        timestamp fecha_seguimiento
        text observaciones
        varchar estado_resultante
        timestamp fecha_creacion
    }

    PROGRAMACION_SEGUIMIENTO {
        int id_programacion PK
        int id_atencion FK
        int id_profesional FK
        timestamp fecha_programada
        varchar estado_cita
        timestamp fecha_cierre
        text resultado_sesion
        timestamp fecha_creacion
    }

    CITACION_COMUNICACION {
        int id_citacion PK
        int id_aprendiz FK
        int id_atencion FK
        int id_profesional FK
        varchar asunto
        text cuerpo_borrador
        varchar estado_envio
        varchar canal_contacto
        timestamp fecha_envio_realizado
        timestamp fecha_creacion
    }

    REGISTRO_AUDITORIA {
        bigint id_auditoria PK
        int id_usuario FK
        varchar accion
        varchar entidad_afectada
        varchar id_registro_afectado
        jsonb datos_antes
        jsonb datos_despues
        timestamp fecha_hora
    }



3. Modelo Relacional (3FN)

ROL ( id_rol [PK], codigo [UQ], nombre, descripcion )

COORDINACION ( id_coordinacion [PK], nombre [UQ], sede, activa )

USUARIO ( id_usuario [PK], id_rol [FK → ROL], tipo_documento, numero_documento [UQ], nombre_completo, correo [UQ], telefono, password_hash, activo, fecha_creacion )

APRENDIZ ( id_aprendiz [PK], id_coordinacion [FK → COORDINACION], tipo_documento, numero_documento, nombre_completo, edad, correo, telefono, medio_comunicacion_preferido, programa_formacion, numero_ficha, sede, contacto_emergencia_nombre, contacto_emergencia_parentesco, contacto_emergencia_telefono, fecha_registro ) — Restricción única compuesta: UQ(tipo_documento, numero_documento)

ATENCION_INICIAL ( id_atencion [PK], id_aprendiz [FK → APRENDIZ], id_profesional [FK → USUARIO], id_coordinacion [FK → COORDINACION], fecha_atencion, motivo_consulta, ambito, nivel_prioridad, observaciones, estado_caso, fecha_creacion, fecha_actualizacion )

SEGUIMIENTO ( id_seguimiento [PK], id_atencion 

$$FK → ATENCION_INICIAL$$

, id_profesional [FK → USUARIO], numero_sesion, tipo_intervencion, fecha_seguimiento, observaciones, estado_resultante, fecha_creacion ) — Restricción única compuesta: UQ(id_atencion, numero_sesion)

PROGRAMACION_SEGUIMIENTO ( id_programacion [PK], id_atencion 

$$FK → ATENCION_INICIAL$$

, id_profesional [FK → USUARIO], fecha_programada, estado_cita, fecha_cierre, resultado_sesion, fecha_creacion )

CITACION_COMUNICACION ( id_citacion [PK], id_aprendiz [FK → APRENDIZ], id_atencion 

$$FK → ATENCION_INICIAL NULL$$

, id_profesional [FK → USUARIO], asunto, cuerpo_borrador, estado_envio, canal_contacto, fecha_envio_realizado, fecha_creacion )

REGISTRO_AUDITORIA ( id_auditoria [PK], id_usuario [FK → USUARIO], accion, entidad_afectada, id_registro_afectado, datos_antes, datos_despues, fecha_hora )

4. Script DDL Base (PostgreSQL)

CREATE TABLE rol (
    id_rol SERIAL PRIMARY KEY,
    codigo VARCHAR(30) NOT NULL UNIQUE CHECK (codigo IN ('ADMINISTRADOR', 'COORDINADOR', 'PROFESIONAL_PSICOSOCIAL')),
    nombre VARCHAR(60) NOT NULL,
    descripcion VARCHAR(255)
);

CREATE TABLE coordinacion (
    id_coordinacion SERIAL PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL UNIQUE,
    sede VARCHAR(100) NOT NULL,
    activa BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE usuario (
    id_usuario SERIAL PRIMARY KEY,
    id_rol INT NOT NULL REFERENCES rol(id_rol),
    tipo_documento VARCHAR(10) NOT NULL,
    numero_documento VARCHAR(25) NOT NULL UNIQUE,
    nombre_completo VARCHAR(150) NOT NULL,
    correo VARCHAR(150) NOT NULL UNIQUE,
    telefono VARCHAR(25) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE aprendiz (
    id_aprendiz SERIAL PRIMARY KEY,
    id_coordinacion INT NOT NULL REFERENCES coordinacion(id_coordinacion),
    tipo_documento VARCHAR(10) NOT NULL,
    numero_documento VARCHAR(25) NOT NULL,
    nombre_completo VARCHAR(150) NOT NULL,
    edad SMALLINT NOT NULL CHECK (edad BETWEEN 14 AND 100),
    correo VARCHAR(150) NULL,
    telefono VARCHAR(25) NULL,
    medio_comunicacion_preferido VARCHAR(25) NOT NULL
        CHECK (medio_comunicacion_preferido IN ('CORREO', 'TELEFONO', 'WHATSAPP', 'PRESENCIAL')),
    programa_formacion VARCHAR(150) NOT NULL,
    numero_ficha VARCHAR(30) NOT NULL,
    sede VARCHAR(100) NOT NULL,
    contacto_emergencia_nombre VARCHAR(150) NOT NULL,
    contacto_emergencia_parentesco VARCHAR(60) NOT NULL,
    contacto_emergencia_telefono VARCHAR(25) NOT NULL,
    fecha_registro TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_aprendiz_documento UNIQUE (tipo_documento, numero_documento),
    CONSTRAINT chk_aprendiz_medio_contacto CHECK (correo IS NOT NULL OR telefono IS NOT NULL)
);

CREATE INDEX idx_aprendiz_nombre ON aprendiz (nombre_completo);
CREATE INDEX idx_aprendiz_num_doc ON aprendiz (numero_documento);

CREATE TABLE atencion_inicial (
    id_atencion SERIAL PRIMARY KEY,
    id_aprendiz INT NOT NULL REFERENCES aprendiz(id_aprendiz),
    id_profesional INT NOT NULL REFERENCES usuario(id_usuario),
    id_coordinacion INT NOT NULL REFERENCES coordinacion(id_coordinacion),
    fecha_atencion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    motivo_consulta TEXT NOT NULL,
    ambito VARCHAR(20) NOT NULL CHECK (ambito IN ('ACADEMICO', 'PERSONAL')),
    nivel_prioridad VARCHAR(20) NOT NULL DEFAULT 'MEDIA'
        CHECK (nivel_prioridad IN ('BAJA', 'MEDIA', 'ALTA', 'CRITICA')),
    observaciones TEXT NOT NULL,
    estado_caso VARCHAR(25) NOT NULL DEFAULT 'IDENTIFICADA'
        CHECK (estado_caso IN (
            'IDENTIFICADA',
            'CONTACTADA',
            'EN_SEGUIMIENTO',
            'PENDIENTE_SEGUIMIENTO',
            'CERRADA',
            'REMITIDO'
        )),
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_atencion_profesional ON atencion_inicial (id_profesional);
CREATE INDEX idx_atencion_coordinacion ON atencion_inicial (id_coordinacion);
CREATE INDEX idx_atencion_fecha ON atencion_inicial (fecha_atencion);
CREATE INDEX idx_atencion_estado ON atencion_inicial (estado_caso);
CREATE INDEX idx_atencion_prioridad ON atencion_inicial (nivel_prioridad);

CREATE TABLE seguimiento (
    id_seguimiento SERIAL PRIMARY KEY,
    id_atencion INT NOT NULL REFERENCES atencion_inicial(id_atencion),
    id_profesional INT NOT NULL REFERENCES usuario(id_usuario),
    numero_sesion INT NOT NULL CHECK (numero_sesion >= 1),
    tipo_intervencion VARCHAR(40) NOT NULL
        CHECK (tipo_intervencion IN (
            'SESION_INDIVIDUAL',
            'CONTACTO_TELEFONICO',
            'ORIENTACION',
            'INASISTENCIA',
            'REMISION'
        )),
    fecha_seguimiento TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    observaciones TEXT NOT NULL,
    estado_resultante VARCHAR(25) NOT NULL
        CHECK (estado_resultante IN (
            'IDENTIFICADA',
            'CONTACTADA',
            'EN_SEGUIMIENTO',
            'PENDIENTE_SEGUIMIENTO',
            'CERRADA',
            'REMITIDO'
        )),
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_seguimiento_orden UNIQUE (id_atencion, numero_sesion)
);

CREATE TABLE programacion_seguimiento (
    id_programacion SERIAL PRIMARY KEY,
    id_atencion INT NOT NULL REFERENCES atencion_inicial(id_atencion),
    id_profesional INT NOT NULL REFERENCES usuario(id_usuario),
    fecha_programada TIMESTAMP NOT NULL,
    estado_cita VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE'
        CHECK (estado_cita IN ('PENDIENTE', 'REALIZADA', 'VENCIDA', 'CANCELADA')),
    fecha_cierre TIMESTAMP NULL,
    resultado_sesion TEXT NULL,
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_cierre_programacion CHECK (
        estado_cita <> 'REALIZADA' OR (fecha_cierre IS NOT NULL AND resultado_sesion IS NOT NULL)
    )
);

CREATE INDEX idx_prog_fecha_estado ON programacion_seguimiento (fecha_programada, estado_cita);

CREATE TABLE citacion_comunicacion (
    id_citacion SERIAL PRIMARY KEY,
    id_aprendiz INT NOT NULL REFERENCES aprendiz(id_aprendiz),
    id_atencion INT NULL REFERENCES atencion_inicial(id_atencion),
    id_profesional INT NOT NULL REFERENCES usuario(id_usuario),
    asunto VARCHAR(180) NOT NULL,
    cuerpo_borrador TEXT NOT NULL,
    estado_envio VARCHAR(20) NOT NULL DEFAULT 'BORRADOR'
        CHECK (estado_envio IN ('BORRADOR', 'REALIZADA', 'CANCELADA')),
    canal_contacto VARCHAR(30) NULL
        CHECK (canal_contacto IN ('CORREO', 'TELEFONO', 'WHATSAPP', 'PRESENCIAL')),
    fecha_envio_realizado TIMESTAMP NULL,
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_citacion_realizada CHECK (
        estado_envio <> 'REALIZADA' OR (canal_contacto IS NOT NULL AND fecha_envio_realizado IS NOT NULL)
    )
);

CREATE TABLE registro_auditoria (
    id_auditoria BIGSERIAL PRIMARY KEY,
    id_usuario INT NULL REFERENCES usuario(id_usuario),
    accion VARCHAR(30) NOT NULL,
    entidad_afectada VARCHAR(60) NOT NULL,
    id_registro_afectado VARCHAR(50),
    datos_antes JSONB,
    datos_despues JSONB,
    fecha_hora TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_auditoria_fecha ON registro_auditoria (fecha_hora);
CREATE INDEX idx_auditoria_usuario ON registro_auditoria (id_usuario);



5. Criterios de Aceptación y Trazabilidad (HU, PBI y PA)

Referencia

Historia / PBI

Escenario

Validación en Base de Datos

PA-01

HU-01

Registrar atención válida

Crea el registro en atencion_inicial con aprendiz, profesional, coordinación, fecha, motivo y observaciones.

PB1007

PB1007

Registrar aprendices y contacto

Valida UQ(tipo_documento, numero_documento) para alertar duplicados y exige al menos un medio de contacto en aprendiz.

PB1008

PB1008

Categorizar por motivo y prioridad

Persiste motivo_consulta, ambito (ACADEMICO/PERSONAL), nivel_prioridad e id_coordinacion para filtrado.

PB1009

PB1009

Preparar citaciones

Guarda cuerpo_borrador editable en citacion_comunicacion con estado BORRADOR y exige canal_contacto + fecha_envio_realizado al marcarse REALIZADA.

PA-02

HU-02

Buscar aprendiz existente

Consulta por numero_documento o nombre_completo en aprendiz y recupera sus atenciones previas.

PA-03

HU-03, PBI010

Registrar seguimiento y gestiones

Inserta fila en seguimiento con tipo_intervencion, numero_sesion incremental y autoría del profesional; actualiza estado_caso (incluyendo PENDIENTE_SEGUIMIENTO por inasistencia).

PBI011

PBI011

Programar próximos seguimientos

Registra citas en programacion_seguimiento, identifica vencidas (fecha_programada < NOW()) y exige fecha_cierre y resultado_sesion al cerrarse.

PA-04

HU-04, PBI012

Consultar indicadores y exportar

Agrega conteos por estado (IDENTIFICADA, CONTACTADA, EN_SEGUIMIENTO, PENDIENTE_SEGUIMIENTO, CERRADA), profesional, coordinación y periodo.

PA-05

HU-05

Usuario sin permisos intenta acceder

Verifica usuario.id_rol y guarda evento ACCESO_DENEGADO en registro_auditoria.

PA-06

HU-02, HU-03

Consultar antecedentes completos

Consolida perfil de aprendiz + atencion_inicial + seguimiento + citacion_comunicacion + programacion_seguimiento ordenados cronológicamente.
