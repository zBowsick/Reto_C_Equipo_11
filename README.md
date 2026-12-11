# Especificación Integral del Sistema — RETO C
Proyecto: Sistema de Consolidado y Seguimiento de Atenciones Psicosociales y Vinculación de Mesa Sectorial
Referencia: RETO C
Enfoque: Spec-Driven Development (SDD) — Análisis, Diseño y Modelo de Datos[cite: 1, 2, 3]

## 1. Propósito y Alcance del Sistema

Reemplazar los registros manuales dispersos en hojas de cálculo por una plataforma centralizada, trazable y confidencial que cubre dos dominios funcionales[cite: 2]:

1. Atenciones Psicosociales (Bienestar al Aprendiz): HU-01 a HU-05 | RF-01 a RF-07 | PA-01 a PA-06 (cubre modelo de datos, reglas de negocio y trazabilidad)[cite: 1, 2].
2. Gestión de Organizaciones, Prospectos y Vinculación (Mesa Sectorial): PBI007 a PBI012 | RF-08 a RF-13 (cubre reglas de negocio y requisitos funcionales)[cite: 2, 3].

## 2. Roles del Sistema y Control de Confidencialidad

| Rol / Actor | Código en BD | Responsabilidades Principales | Restricciones de Confidencialidad y Permisos |
| :--- | :--- | :--- | :--- |
| Profesional Psicosocial (Psicólogo) | PROFESIONAL_PSICOSOCIAL | Registrar atenciones (HU-01), buscar aprendices y consultar historial consolidado (HU-02), registrar seguimientos cronológicos (HU-03). | Usuario autenticado con acceso restringido a aprendices y casos del área de Bienestar al Aprendiz (RF-02). |
| Coordinador (Bienestar) | COORDINADOR | Consultar indicadores agregados por profesional, coordinación/sede y período (HU-04). | Accede únicamente a estadísticas agregadas; sin acceso a notas clínicas individuales (RF-07). |
| Administrador (Bienestar) | ADMINISTRADOR | Gestionar perfiles, roles diferenciados, permisos y consultar bitácora de auditoría (HU-05). | No puede visualizar casos psicosociales salvo que cuente con una credencial válida, explícita y auditada (RF-02, PA-05). |
| Aprendiz | — (Entidad APRENDIZ) | Sujeto de atención y seguimiento dentro de Bienestar al Aprendiz. | Información protegida por confidencialidad unirrol y trazabilidad institucional. |
| Facilitador de Mesa Sectorial | — (Módulo Mesa Sectorial) | Registrar prospectos (PBI007), preparar/confirmar comunicaciones (PBI009), registrar gestiones (PBI010) y programar seguimientos (PBI011). | Opera exclusivamente en el módulo de vinculación de Mesa Sectorial. |
| Metodólogo | — (Módulo Mesa Sectorial) | Categorizar organizaciones por tipo, ámbito, pertinencia y Mesa Sectorial (PBI008). | Opera exclusivamente en categorización y priorización de prospectos. |
| Coordinador de Mesa Sectorial | — (Módulo Mesa Sectorial) | Consultar indicadores de vinculación filtrados y exportar listados en formato CSV (PBI012). | Accede a indicadores y reportes tabulares de Mesa Sectorial.[cite: 1, 2]

## 3. Reglas de Negocio y Requisitos Funcionales Consolidados

### 3.1 Identificación, Control de Acceso y Auditoría (HU-01, HU-02, HU-05)

* RN-01 / RF-01 — Registro y consulta de datos del aprendiz (HU-01, HU-02):
  * Se registran y consultan los datos básicos y de caracterización del aprendiz: tipo de documento, número de documento, nombre completo, edad, correo, teléfono, programa de formación, número de ficha, sede y datos obligatorios de contacto de emergencia (nombre, parentesco y teléfono).
  * La búsqueda debe habilitarse tanto por numero_documento como por nombre_completo.
* RN-02 / RF-02 — Control de acceso unirrol y pertenencia al área (HU-05, PA-05):
  * Cada usuario del sistema posee un único rol (ADMINISTRADOR, COORDINADOR, PROFESIONAL_PSICOSOCIAL).
  * Únicamente los profesionales encargados de bienestar pertenecientes al área pueden consultar o gestionar casos psicosociales. Los perfiles administrativos sin asignación al área tienen denegado el acceso al contenido clínico salvo credencial válida y explícita.
  * Todo intento de acceso sin permisos o sin credencial válida se deniega inmediatamente (PA-05).
* RN-03 / RF-03 — Registro de auditoría con instantáneas (HU-05, PA-05):
  * Toda operación crítica (inicios de sesión, creación/consulta de registros, cambios de perfiles/permisos, exportaciones e intentos de acceso denegados) se registra en REGISTRO_AUDITORIA.
  * Almacena usuario, rol, acción, entidad/recurso afectado, identificador del registro, fecha/hora y el estado datos_antes y datos_despues en formato JSONB[cite: 1, 2, 3].

### 3.2 Atenciones Psicosociales, Seguimientos y Estadísticas (HU-01 a HU-04)

* RN-04 / RF-04 — Registro de atención psicosocial y trazabilidad de coordinación (HU-01, PA-01):
  * Historia: Como profesional psicosocial, quiero registrar una atención para conservar la información institucional.
  * Asocia aprendiz, fecha de atención, motivo de consulta en texto libre, observaciones y profesional responsable, validando todos los campos obligatorios antes de persistir.
  * Trazabilidad histórica: La coordinación académica se vincula al APRENDIZ (coordinación actual) y se replica en cada ATENCION_INICIAL para conservar la foto histórica del momento de la atención, evitando distorsiones en reportes si el aprendiz cambia de ficha o coordinación.
* RN-05 / RF-05 — Registro cronológico de seguimiento (HU-03, PA-03):
  * Historia: Como profesional psicosocial, quiero documentar sesiones posteriores para mantener la continuidad del proceso.
  * Cada sesión posterior se vincula a una atención inicial existente, conserva estrictamente su orden cronológico (numero_sesion incremental + fecha_seguimiento) y mantiene la autoría del profesional que registra cada sesión (pudiendo ser el mismo profesional u otro distinto).
  * Maneja y actualiza los estados del caso: ABIERTO, EN_SEGUIMIENTO, CERRADO, REMITIDO.
* RN-06 / RF-06 — Consulta de antecedentes consolidados (HU-02, PA-02, PA-06):
  * Historia: Como profesional, quiero consultar antecedentes para conocer intervenciones anteriores.
  * Al consultar un aprendiz por documento o nombre, despliega una vista consolidada que integra perfil del aprendiz, atenciones previas y seguimientos cronológicos, junto con remisiones, alertas y estado actual.
* RN-07 / RF-07 — Indicadores y estadísticas psicosociales (HU-04, PA-04):
  * Historia: Como coordinador, quiero visualizar indicadores para medir gestión y cobertura.
  * Presenta indicadores agregados (sin exponer detalles clínicos confidenciales) filtrables por profesional responsable, coordinación/sede y rango de período[cite: 1, 2, 3].

### 3.3 Gestión de Organizaciones, Prospectos y Vinculación — Mesa Sectorial (PBI007 a PBI012)

* RN-08 / RF-08 — Registro de organizaciones con alerta de duplicados (PBI007):
  * Historia: Como facilitador de Mesa Sectorial, quiero registrar organizaciones potenciales y sus contactos para construir una base de prospectos.
  * Registra nombre, tipo de entidad, país, contacto y medio de comunicación (obligatorios: nombre y al menos un medio de contacto).
  * Si existe coincidencia por nombre y país, muestra advertencia de posible duplicado sin bloquear el guardado y lista la organización en el catálogo de prospectos.
* RN-09 / RF-09 — Categorización y filtrado de organizaciones (PBI008):
  * Historia: Como metodólogo, quiero categorizar organizaciones por ámbito y pertinencia para priorizar acercamientos relevantes.
  * Asigna tipo de entidad, ámbito (nacional o internacional), Mesa Sectorial y valoración de pertinencia, permitiendo filtrar el listado por categoría y Mesa Sectorial.
* RN-10 / RF-10 — Preparación y envío confirmado de comunicaciones (PBI009):
  * Historia: Como facilitador, quiero preparar comunicaciones de acercamiento para agilizar el primer contacto.
  * Genera un borrador editable con el nombre de la organización y la Mesa Sectorial. No se enviará ninguna comunicación sin confirmación explícita del usuario. Al marcarse como realizado, registra fecha y canal utilizado.
* RN-11 / RF-11 — Registro de gestiones y filtro de pendientes de respuesta (PBI010):
  * Historia: Como facilitador, quiero registrar respuestas y gestiones de seguimiento para conocer el avance de cada vinculación.
  * Registra fecha, tipo, observación y responsable; gestiona transiciones entre identificada, contactada, con respuesta y vinculada conservando todo el historial, e incluye filtro de organizaciones contactadas sin respuesta (pendientes de respuesta).
* RN-12 / RF-12 — Programación y cierre de próximos seguimientos (PBI011):
  * Historia: Como facilitador, quiero programar próximos contactos para evitar que los prospectos queden sin seguimiento.
  * Asigna fecha de seguimiento y responsable, destaca visualmente las tareas vencidas y conserva fecha de ejecución y resultado al marcar el seguimiento como realizado.
* RN-13 / RF-13 — Indicadores de vinculación y exportación CSV (PBI012):
  * Historia: Como coordinador de Mesa Sectorial, quiero consultar indicadores de vinculación para evaluar el avance de la gestión.
  * Muestra totales de organizaciones identificadas, contactadas, con respuesta, sin respuesta y vinculadas filtrables por Mesa Sectorial y período, garantizando exactitud con los registros filtrados y descarga en formato CSV[cite: 2, 3].

## 4. Diseño de Base de Datos — Dominio Atenciones Psicosociales

### 4.1 Modelo Entidad-Relación (MER)

```mermaid
erDiagram
    ROL ||--o{ USUARIO : "asigna (1:N)"
    USUARIO ||--o{ REGISTRO_AUDITORIA : "genera (1:N)"
    COORDINACION ||--o{ APRENDIZ : "agrupa (1:N)"
    COORDINACION ||--o{ ATENCION_INICIAL : "registra_en (1:N)"
    APRENDIZ ||--o{ ATENCION_INICIAL : "recibe (1:N)"
    USUARIO ||--o{ ATENCION_INICIAL : "atiende_inicialmente (1:N)"
    ATENCION_INICIAL ||--o{ SEGUIMIENTO : "tiene (1:N)"
    USUARIO ||--o{ SEGUIMIENTO : "documenta (1:N)"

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
        timestamp fecha_seguimiento
        text observaciones
        varchar estado_resultante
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
```[cite: 1]

### 4.2 Modelo Relacional (3FN)

* ROL ( id_rol [PK], codigo [UQ], nombre, descripcion )
* COORDINACION ( id_coordinacion [PK], nombre [UQ], sede, activa )
* USUARIO ( id_usuario [PK], id_rol [FK → ROL], tipo_documento, numero_documento [UQ], nombre_completo, correo [UQ], telefono, password_hash, activo, fecha_creacion )
* APRENDIZ ( id_aprendiz [PK], id_coordinacion [FK → COORDINACION], tipo_documento, numero_documento, nombre_completo, edad, correo, telefono, programa_formacion, numero_ficha, sede, contacto_emergencia_nombre, contacto_emergencia_parentesco, contacto_emergencia_telefono, fecha_registro ) — Restricción única compuesta: UQ(tipo_documento, numero_documento)
* ATENCION_INICIAL ( id_atencion [PK], id_aprendiz [FK → APRENDIZ], id_profesional [FK → USUARIO], id_coordinacion [FK → COORDINACION], fecha_atencion, motivo_consulta, observaciones, estado_caso, fecha_creacion, fecha_actualizacion )
* SEGUIMIENTO ( id_seguimiento [PK], id_atencion [FK → ATENCION_INICIAL], id_profesional [FK → USUARIO], numero_sesion, fecha_seguimiento, observaciones, estado_resultante, fecha_creacion ) — Restricción única compuesta: UQ(id_atencion, numero_sesion)
* REGISTRO_AUDITORIA ( id_auditoria [PK], id_usuario [FK → USUARIO], accion, entidad_afectada, id_registro_afectado, datos_antes, datos_despues, fecha_hora )[cite: 1]

### 4.3 Script DDL Base (PostgreSQL)

```sql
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
    correo VARCHAR(150) NOT NULL,
    telefono VARCHAR(25) NOT NULL,
    programa_formacion VARCHAR(150) NOT NULL,
    numero_ficha VARCHAR(30) NOT NULL,
    sede VARCHAR(100) NOT NULL,
    contacto_emergencia_nombre VARCHAR(150) NOT NULL,
    contacto_emergencia_parentesco VARCHAR(60) NOT NULL,
    contacto_emergencia_telefono VARCHAR(25) NOT NULL,
    fecha_registro TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_aprendiz_documento UNIQUE (tipo_documento, numero_documento)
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
    observaciones TEXT NOT NULL,
    estado_caso VARCHAR(20) NOT NULL DEFAULT 'ABIERTO'
        CHECK (estado_caso IN ('ABIERTO', 'EN_SEGUIMIENTO', 'CERRADO', 'REMITIDO')),
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_atencion_profesional ON atencion_inicial (id_profesional);
CREATE INDEX idx_atencion_coordinacion ON atencion_inicial (id_coordinacion);
CREATE INDEX idx_atencion_fecha ON atencion_inicial (fecha_atencion);

CREATE TABLE seguimiento (
    id_seguimiento SERIAL PRIMARY KEY,
    id_atencion INT NOT NULL REFERENCES atencion_inicial(id_atencion),
    id_profesional INT NOT NULL REFERENCES usuario(id_usuario),
    numero_sesion INT NOT NULL CHECK (numero_sesion >= 1),
    fecha_seguimiento TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    observaciones TEXT NOT NULL,
    estado_resultante VARCHAR(20) NOT NULL
        CHECK (estado_resultante IN ('ABIERTO', 'EN_SEGUIMIENTO', 'CERRADO', 'REMITIDO')),
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_seguimiento_orden UNIQUE (id_atencion, numero_sesion)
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
```[cite: 1]

## 5. Matriz de Trazabilidad y Criterios de Aceptación

| Regla | Historia / PBI | Req. Funcional | Prueba Aceptación | Criterio de Verificación y Validación en Base de Datos |
| :--- | :--- | :--- | :--- | :--- |
| RN-01 | HU-01, HU-02 | RF-01 | PA-02 | Consulta por numero_documento o nombre_completo en aprendiz recuperando datos básicos completos y atenciones previas. |
| RN-02 | HU-05 | RF-02 | PA-05 | Verifica usuario.id_rol y pertenencia al área; deniega acceso inmediato a perfiles sin permisos o sin credencial válida. |
| RN-03 | HU-05 | RF-03 | PA-05 | Guarda evento (incluyendo ACCESO_DENEGADO) en registro_auditoria con usuario, rol, fecha/hora, recurso y instantáneas JSON. |
| RN-04 | HU-01 | RF-04 | PA-01 | Inserta aprendiz (si no existe) y crea registro en atencion_inicial con estado_caso = 'ABIERTO', profesional, coordinación, fecha, motivo y observaciones. |
| RN-05 | HU-03 | RF-05 | PA-03 | Inserta fila en seguimiento con numero_sesion incremental y autoría del profesional actual; actualiza estado_caso en atencion_inicial. |
| RN-06 | HU-02, HU-03 | RF-06 | PA-02, PA-06 | Consolida perfil de aprendiz + atencion_inicial + seguimiento ordenados cronológicamente, junto con remisiones, alertas y estado actual. |
| RN-07 | HU-04 | RF-07 | PA-04 | Agrupa atencion_inicial por id_profesional, id_coordinacion y rango de fecha_atencion generando indicadores agregados exactos. |
| RN-08 | PBI007 | RF-08 | — | Exige nombre y al menos un medio de contacto; advierte posible duplicado por nombre y país sin bloquear el guardado. |
| RN-09 | PBI008 | RF-09 | — | Guarda tipo de entidad, ámbito, valoración de pertinencia y Mesa Sectorial; filtra correctamente en el listado. |
| RN-10 | PBI009 | RF-10 | — | Genera borrador editable; ejecuta envío solo con confirmación explícita del usuario; registra fecha y canal al marcar contacto realizado. |
| RN-11 | PBI010 | RF-11 | — | Conserva historial de gestiones; gestiona transición de estados (identificada → contactada → con respuesta → vinculada) y filtra pendientes de respuesta. |
| RN-12 | PBI011 | RF-12 | — | Destaca visualmente tareas vencidas; al cerrar seguimiento registra fecha de ejecución y resultado obtenido. |
| RN-13 | PBI012 | RF-13 | — | Muestra totales exactos consistentes con filtros por Mesa Sectorial y período, permitiendo descarga en formato CSV.[cite: 1, 2, 3]
