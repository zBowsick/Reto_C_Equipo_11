BEGIN;

ALTER TABLE usuario ADD COLUMN IF NOT EXISTS edad SMALLINT;
ALTER TABLE usuario ADD COLUMN IF NOT EXISTS medio_comunicacion_preferido VARCHAR(30);
ALTER TABLE usuario ADD COLUMN IF NOT EXISTS programa_formacion VARCHAR(180);
ALTER TABLE usuario ADD COLUMN IF NOT EXISTS ficha VARCHAR(25);
ALTER TABLE usuario ADD COLUMN IF NOT EXISTS sede VARCHAR(100);
ALTER TABLE usuario ADD COLUMN IF NOT EXISTS contacto_emergencia_nombre VARCHAR(150);
ALTER TABLE usuario ADD COLUMN IF NOT EXISTS contacto_emergencia_parentesco VARCHAR(50);
ALTER TABLE usuario ADD COLUMN IF NOT EXISTS contacto_emergencia_telefono VARCHAR(25);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'chk_usuario_edad'
          AND conrelid = 'usuario'::regclass
    ) THEN
        ALTER TABLE usuario
            ADD CONSTRAINT chk_usuario_edad
            CHECK (edad IS NULL OR edad BETWEEN 14 AND 100);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'chk_usuario_medio_comunicacion'
          AND conrelid = 'usuario'::regclass
    ) THEN
        ALTER TABLE usuario
            ADD CONSTRAINT chk_usuario_medio_comunicacion
            CHECK (
                medio_comunicacion_preferido IS NULL OR
                medio_comunicacion_preferido IN
                    ('LLAMADA', 'WHATSAPP', 'CORREO', 'PRESENCIAL')
            );
    END IF;
END $$;

COMMIT;
