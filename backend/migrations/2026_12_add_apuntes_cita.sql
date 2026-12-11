BEGIN;

CREATE TABLE IF NOT EXISTS apunte_cita (
    id_apunte       SERIAL PRIMARY KEY,
    id_solicitud    INT NOT NULL REFERENCES solicitud_cita(id_solicitud) ON DELETE CASCADE,
    id_profesional  INT NOT NULL REFERENCES usuario(id_usuario),
    contenido       TEXT NOT NULL CHECK (length(trim(contenido)) > 0),
    fecha_registro  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_apunte_cita_solicitud_fecha
    ON apunte_cita(id_solicitud, fecha_registro);

COMMIT;
