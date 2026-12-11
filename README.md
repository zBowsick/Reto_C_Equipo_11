# Conecta — Sistema de Atenciones Psicosociales SENA
**RETO C · Spec-Driven Development**

---

## 1. Arquitectura del Sistema

```
┌─────────────────────────────────────────────────────────────────────┐
│                        CLIENTE (Browser)                            │
│           React 18 + TypeScript + Tailwind CSS                      │
│  ┌──────────┐ ┌───────────┐ ┌──────────────┐ ┌──────────────────┐  │
│  │  Login   │ │ Dashboard │ │ FichaAtencion│ │   Indicadores    │  │
│  │ (RBAC)   │ │ (Panel)   │ │  (2 Tabs)    │ │  + Exportar XLSX │  │
│  └──────────┘ └───────────┘ └──────────────┘ └──────────────────┘  │
│       ↕ axios + JWT Bearer token                                    │
└──────────────────────────┬──────────────────────────────────────────┘
                           │ HTTP/REST  /api/v1/...
┌──────────────────────────▼──────────────────────────────────────────┐
│                   BACKEND — FastAPI (Python 3.11+)                  │
│  ┌────────┐ ┌──────────┐ ┌───────────┐ ┌──────────┐ ┌───────────┐  │
│  │  auth  │ │aprendices│ │atenciones │ │seguimient│ │indicadores│  │
│  │  JWT   │ │+duplicado│ │+historial │ │+programac│ │+xlsx      │  │
│  └────────┘ └──────────┘ └───────────┘ └──────────┘ └───────────┘  │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌────────────────────────┐ │
│  │citaciones│ │auditoria │ │ citas    │ │ APScheduler (07:00 BOG)│ │
│  │+envío    │ │(solo ADM)│ │+apuntes  │ │ Recordatorios por mail│ │
│  └──────────┘ └──────────┘ └──────────┘ └────────────────────────┘ │
│                    ↕ SQLAlchemy async (asyncpg)                      │
└──────────────────────────┬──────────────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────────────────┐
│              PostgreSQL 15 (3FN)                                    │
│  rol · coordinacion · usuario · aprendiz · atencion                 │
│  seguimiento · citacion_comunicacion · programacion_seguimiento     │
│  disponibilidad_profesional · solicitud_cita · apunte_cita · auditoria │
└─────────────────────────────────────────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────────────────┐
│                   Servicio SMTP (aiosmtplib)                        │
│  Citaciones (acción explícita) + Recordatorios (scheduler)         │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 2. Matriz RBAC

| Operación                                  | ADMINISTRADOR | COORDINADOR | PROFESIONAL_PSICOSOCIAL |
|--------------------------------------------|:-------------:|:-----------:|:-----------------------:|
| Registrar / editar aprendices              | ✅            | ❌         | ✅ (propios)            |
| Registrar atenciones                       | ✅            | ❌         | ✅                      |
| Ver historial (atenciones y seguimientos)  | ✅            | ❌         | ✅ (propios)            |
| Registrar seguimientos                     | ✅            | ❌         | ✅                      |
| Programar próximas sesiones                | ✅            | ❌         | ✅                      |
| Crear / editar borradores de citación      | ✅            | ❌         | ✅                      |
| **Enviar correo (citación)**               | ✅            | ❌         | ✅                      |
| Ver indicadores agregados                  | ✅            | ✅         | ❌                      |
| Exportar .xlsx                             | ✅            | ✅         | ❌                      |
| **Editar datos de CUALQUIER usuario/reg.** | ✅            | ❌         | ❌                      |
| Gestionar usuarios y roles                 | ✅            | ❌         | ❌                      |
| Consultar bitácora de auditoría            | ✅            | ❌         | ❌                      |

> **Regla clave (HU-05):** Solo el rol `ADMINISTRADOR` puede editar registros de otros usuarios.
> Los demás roles solo modifican sus propios registros.
> Las cuentas `APRENDIZ` pueden solicitar y cancelar sus propias citas; solo el especialista asignado publica disponibilidad y responde sus solicitudes.

---

## 3. Flujos clave

### 3a. Alerta no bloqueante de duplicado (PBI007)
```
Usuario llena formulario
    → Frontend llama GET /aprendices/verificar-duplicado?tipo=CC&numero=12345
    → API responde { existe: true, aprendiz: {...}, mensaje: "..." }
    → Frontend muestra <AlertaDuplicado> con datos del existente
    → Usuario elige:
        [Cancelar]              → no se guarda nada
        [Continuar de todas formas] → POST /aprendices/?forzar=true
    → Aprendiz creado, disponible en listado institucional
```

### 3b. Citación con envío real de correo (PBI009)
```
1. POST /citaciones/           → crea BORRADOR (no envía nada)
2. PATCH /citaciones/{id}      → edita texto libremente
3. Usuario pulsa "Enviar"      → modal de confirmación en UI
4. POST /citaciones/{id}/enviar { confirmar_envio: true }
   → Backend: llama aiosmtplib → envía correo real
   → Actualiza estado_envio = "REALIZADA", registra fecha y canal
   → Auditoria: accion = "EMAIL_ENVIADO"
   NUNCA envía sin confirmar_envio=true (PBI009 criterio 3)
```

### 3c. Recordatorios externos (PBI011)
```
APScheduler: cron 07:00 America/Bogotá
    → Consulta programacion_seguimiento donde:
        estado_programacion = 'PENDIENTE'
        AND fecha_programada <= NOW() + 2 días
        AND email_recordatorio_enviado = FALSE
    → Para cada una: envía correo real al profesional asignado
    → Marca email_recordatorio_enviado = TRUE
    → Si fecha_programada < NOW(): marca estado_programacion = 'VENCIDA'
    Frontend: muestra badge ⚠ VENCIDO / 🔔 Próximo según fecha
```

### 3d. Solicitud de cita desde el portal
```
1. El especialista publica espacios concretos en su agenda interna.
2. El aprendiz selecciona especialista, fecha y horario disponible.
3. Envía el motivo, teléfono, programa y ficha; sus datos de identidad
   se toman de su cuenta.
4. El horario queda reservado mientras la solicitud está PENDIENTE.
5. El especialista confirma o rechaza; el aprendiz puede cancelar su solicitud.
6. Después de confirmar, el profesional asignado abre "Historial y apuntes".
7. El historial reúne las citas confirmadas con ese paciente y permite anexar
   apuntes confidenciales a cada cita; solo ese profesional puede consultarlos.
```

---

## 4. Contrato de API (resumen de endpoints)

### Auth
| Método | Ruta                 | Descripción        | Roles   |
|--------|----------------------|--------------------|---------|
| POST   | `/api/v1/auth/token` | Login, obtiene JWT | Público |
| POST   | `/api/v1/auth/registro-aprendiz` | Crear cuenta de aprendiz e iniciar sesión | Público |
| GET    | `/api/v1/auth/me`    | Perfil autenticado | Todos   |
| PATCH  | `/api/v1/auth/me`    | Editar datos personales propios | Todos   |

Las cuentas de aprendiz reciben siempre el rol `APRENDIZ` y solo acceden a su portal personal; no pueden consultar registros clínicos. Cada usuario puede editar sus datos personales, mientras que los roles y el estado de la cuenta solo los administra un administrador desde Gestión de usuarios. Las contraseñas nuevas requieren al menos 8 caracteres, una mayúscula y un carácter especial.

### Aprendices
| Método | Ruta                                      | Descripción           | Roles              |
|--------|-------------------------------------------|-----------------------|--------------------|
| GET    | `/api/v1/aprendices/cuentas?q=`           | Buscar cuentas de acceso de aprendices | ADM, COORD, PROF |
| GET    | `/api/v1/aprendices/verificar-duplicado`  | Chequeo no bloqueante | Todos              |
| POST   | `/api/v1/aprendices/?forzar=bool`         | Crear aprendiz        | PROF, ADM          | 
| GET    | `/api/v1/aprendices/?q=&coordinacion_id=` | Buscar (nombre/doc)   | Todos              |
| GET    | `/api/v1/aprendices/{id}`                 | Obtener ficha         | Todos              |
| PATCH  | `/api/v1/aprendices/{id}`                 | Actualizar            | PROF (propio), ADM |

### Atenciones
| Método | Ruta | Descripción | Roles |
|--------|------|-------------|-------|
| POST | `/api/v1/atenciones/` | Registrar atención (PA-01) | PROF, ADM |
| GET  | `/api/v1/atenciones/` | Listar con filtros (PA-04) | Todos |
| GET  | `/api/v1/atenciones/{id}` | Historial completo (PA-02, PA-06) | Todos |
| PATCH| `/api/v1/atenciones/{id}` | Actualizar estado/categoría | PROF (propio), ADM |

### Seguimientos
| Método | Ruta | Descripción | Roles |
|--------|------|-------------|-------|
| POST | `/api/v1/seguimientos` | Registrar sesión (PA-03) | PROF, ADM |
| GET  | `/api/v1/seguimientos` | Listar | Todos |
| POST | `/api/v1/programaciones` | Programar próxima sesión | PROF, ADM |
| GET  | `/api/v1/programaciones` | Listar programaciones | Todos |
| POST | `/api/v1/programaciones/{id}/cerrar` | Marcar realizada | PROF, ADM |

### Citaciones
| Método | Ruta | Descripción | Roles |
|--------|------|-------------|-------|
| POST | `/api/v1/citaciones/` | Crear borrador | PROF, ADM |
| PATCH| `/api/v1/citaciones/{id}` | Editar borrador | PROF, ADM |
| POST | `/api/v1/citaciones/{id}/enviar` | **Envío real** (confirmar_envio=true) | PROF, ADM |
| GET  | `/api/v1/citaciones/{id_atencion}` | Listar por atención | Todos |

### Agenda y citas
| Método | Ruta | Descripción | Roles |
|--------|------|-------------|-------|
| GET | `/api/v1/citas/profesionales` | Especialistas disponibles | APRENDIZ |
| GET | `/api/v1/citas/profesionales/{id}/disponibilidad` | Horarios reservables | APRENDIZ |
| POST | `/api/v1/citas/` | Solicitar cita en un horario | APRENDIZ |
| GET | `/api/v1/citas/mis-solicitudes` | Ver solicitudes propias | APRENDIZ |
| PATCH | `/api/v1/citas/mis-solicitudes/{id}/cancelar` | Cancelar solicitud propia | APRENDIZ |
| GET / POST | `/api/v1/citas/agenda/disponibilidad` | Consultar / publicar horarios | PROF |
| PATCH | `/api/v1/citas/agenda/disponibilidad/{id}/desactivar` | Retirar horario libre | PROF |
| GET | `/api/v1/citas/agenda/solicitudes` | Ver solicitudes recibidas | PROF |
| PATCH | `/api/v1/citas/agenda/solicitudes/{id}` | Confirmar o rechazar | PROF |
| GET | `/api/v1/citas/agenda/solicitudes/{id}/historial` | Historial de citas confirmadas del paciente | PROF asignado |
| POST | `/api/v1/citas/agenda/solicitudes/{id}/apuntes` | Añadir apunte confidencial a una cita confirmada | PROF asignado |

### Indicadores
| Método | Ruta | Descripción | Roles |
|--------|------|-------------|-------|
| GET | `/api/v1/indicadores/` | Métricas con filtros | ADM, COORD |
| GET | `/api/v1/indicadores/exportar/xlsx` | Descarga .xlsx | ADM, COORD |

### Usuarios y Auditoría
| Método | Ruta | Descripción | Roles |
|--------|------|-------------|-------|
| POST  | `/api/v1/usuarios/` | Crear usuario | ADM |
| GET   | `/api/v1/usuarios/` | Listar usuarios | ADM |
| GET   | `/api/v1/usuarios/roles` | Listar perfiles disponibles | ADM |
| PATCH | `/api/v1/usuarios/{id}` | Editar (cualquier registro) | ADM |
| GET   | `/api/v1/auditoria/` | Bitácora filtrable | ADM |

---

## 5. Levantar el entorno local

### Backend
```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# Mac/Linux:
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Editar .env con tu DATABASE_URL y credenciales SMTP

# Crear la base de datos y ejecutar schema:
psql -U postgres -c "CREATE DATABASE conecta_db;"
psql -U postgres -d conecta_db -f schema.sql
# En bases existentes, aplicar las migraciones aditivas:
psql -U postgres -d conecta_db -v ON_ERROR_STOP=1 -f migrations/2026_12_add_usuario_profile_fields.sql
psql -U postgres -d conecta_db -v ON_ERROR_STOP=1 -f migrations/2026_12_add_apuntes_cita.sql

uvicorn app.main:app --reload --port 8000
# Documentación interactiva: http://localhost:8000/docs
```

### Frontend
```bash
cd frontend
npm install
npm run dev
# App en: http://localhost:5173
```

### Variables de entorno críticas (.env)
```
DATABASE_URL=postgresql+asyncpg://user:password@localhost:5432/conecta_db
SECRET_KEY=<secreto-aleatorio-256-bits>
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=correo@gmail.com
SMTP_PASSWORD=contraseña-de-aplicacion
```

---

## 6. Estructura de carpetas

```
conecta/
├── backend/
│   ├── schema.sql              ← DDL completo + semillas
│   ├── migrations/             ← cambios incrementales para bases existentes
│   ├── requirements.txt
│   ├── .env.example
│   └── app/
│       ├── main.py             ← FastAPI app + lifespan
│       ├── config.py           ← Settings (pydantic-settings)
│       ├── database.py         ← Engine async + get_db
│       ├── models.py           ← ORM SQLAlchemy (9 tablas)
│       ├── schemas.py          ← Pydantic v2 request/response
│       ├── security.py         ← JWT + RBAC (require_roles)
│       ├── routers/
│       │   ├── auth.py
│       │   ├── aprendices.py   ← verificar-duplicado
│       │   ├── atenciones.py   ← PA-01, PA-02, PA-04, PA-06
│       │   ├── seguimientos.py ← PA-03 + programaciones
│       │   ├── citaciones.py   ← borrador + envío explícito
│       │   ├── indicadores.py  ← métricas + xlsx
│       │   ├── usuarios.py     ← solo ADMIN
│       │   └── auditoria.py    ← solo ADMIN
│       └── services/
│           ├── auditoria_service.py  ← log_action con snapshots
│           ├── correo_service.py     ← aiosmtplib SMTP real
│           └── scheduler.py          ← APScheduler recordatorios
│
└── frontend/
    ├── index.html
    ├── package.json
    ├── tailwind.config.js      ← paleta Conecta
    ├── vite.config.ts
    └── src/
        ├── main.tsx
        ├── App.tsx             ← rutas + guards RBAC
        ├── index.css           ← Tailwind base
        ├── types/index.ts      ← tipos TypeScript completos
        ├── api/
        │   ├── client.ts       ← axios + interceptores JWT
        │   ├── auth.ts
        │   ├── aprendices.ts
        │   ├── atenciones.ts
        │   └── indicadores.ts
        ├── context/
        │   └── AuthContext.tsx
        ├── components/
        │   ├── layout/
        │   │   ├── Sidebar.tsx ← navegación + perfil + pie
        │   │   ├── Topbar.tsx  ← fecha + badge confidencial
        │   │   └── AppShell.tsx
        │   └── ui/
        │       ├── Badge.tsx           ← BadgeEstado, BadgePrioridad, BadgeProgramacion
        │       ├── AlertaDuplicado.tsx ← alerta no bloqueante PBI007
        │       └── TarjetaEstado.tsx
        └── pages/
            ├── Login.tsx       ← pantalla dividida institucional
            ├── Dashboard.tsx   ← panel + tarjetas + búsqueda
            ├── Aprendices.tsx  ← tabla escritorio + tarjetas móvil
            ├── NuevoAprendiz.tsx ← formulario + AlertaDuplicado
            ├── FichaAtencion.tsx ← 2 tabs: historial + citación
            ├── Indicadores.tsx   ← barras + dona + xlsx
            └── Auditoria.tsx     ← bitácora filtrable (solo ADM)
```

---

## 7. Pruebas de aceptación (PA-01 a PA-06)

| ID | Escenario | Cómo se verifica |
|----|-----------|------------------|
| PA-01 | Registrar atención válida | POST /atenciones/ con campos completos → 201 + codigo_caso generado |
| PA-02 | Buscar aprendiz y ver historial | GET /aprendices/?q=nombre → GET /atenciones/{id} con historial completo |
| PA-03 | Registrar seguimiento y actualizar historia | POST /seguimientos → numero_sesion incremental + estado_caso actualizado |
| PA-04 | Consultar atenciones por profesional | GET /atenciones/?id_profesional=X → solo sus registros |
| PA-05 | Usuario sin permisos denegado | 403 inmediato + INSERT en auditoria accion=ACCESO_DENEGADO |
| PA-06 | Antecedentes completos consolidados | GET /atenciones/{id} → aprendiz + seguimientos ordenados + citaciones + programaciones |

## 8. Pruebas manuales de caja negra

Consulta los casos ejecutados, resultados y pasos pendientes en [PRUEBAS_CAJA_NEGRA.md](./PRUEBAS_CAJA_NEGRA.md).
