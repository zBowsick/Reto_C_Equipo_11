"""Esquemas Pydantic v2 — request/response validation."""
from __future__ import annotations
from datetime import datetime
import re
from typing import Any, Literal, Optional
from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator

from app.models import (
    RolNombre, TipoDocumentoUsuario, TipoDocumentoAprendiz,
    MedioComunicacion, AmbitoAtencion, NivelPrioridad, EstadoCaso,
    TipoIntervencion, EstadoEnvio, EstadoProgramacion, AccionAuditoria,
)


# ── Auth ──────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    correo_institucional: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    id_usuario: int
    rol: str
    nombres: str
    apellidos: str


# ── Coordinacion ──────────────────────────────────────────────

class CoordinacionOut(BaseModel):
    model_config = {"from_attributes": True}
    id_coordinacion: int
    codigo: str
    nombre: str
    sede: str
    estado: bool


# ── Usuario ───────────────────────────────────────────────────

def validar_contrasena_segura(password: str) -> str:
    if (
        len(password) < 8
        or len(password.encode("utf-8")) > 72
        or not re.search(r"[A-Z]", password)
        or not re.search(r"[^A-Za-z0-9]", password)
    ):
        raise ValueError(
            "La contraseña debe tener mínimo 8 caracteres, una mayúscula y un carácter especial; máximo 72 bytes."
        )
    return password


class UsuarioCreate(BaseModel):
    id_rol: int
    tipo_documento: TipoDocumentoUsuario
    numero_documento: str = Field(min_length=4, max_length=25)
    nombres: str = Field(min_length=2, max_length=100)
    apellidos: str = Field(min_length=2, max_length=100)
    correo_institucional: EmailStr
    telefono: Optional[str] = None
    cargo_especialidad: Optional[str] = None
    password: str = Field(min_length=8, max_length=72)

    @field_validator("password")
    @classmethod
    def validar_password(cls, value: str) -> str:
        return validar_contrasena_segura(value)


class UsuarioRegistroAprendiz(BaseModel):
    tipo_documento: TipoDocumentoUsuario
    numero_documento: str = Field(min_length=4, max_length=25)
    nombres: str = Field(min_length=2, max_length=100)
    apellidos: str = Field(min_length=2, max_length=100)
    correo_institucional: EmailStr
    telefono: Optional[str] = Field(None, min_length=7, max_length=25)
    edad: int = Field(ge=14, le=100)
    medio_comunicacion_preferido: MedioComunicacion
    programa_formacion: str = Field(min_length=3, max_length=180)
    ficha: str = Field(min_length=1, max_length=25)
    sede: str = Field(min_length=2, max_length=100)
    contacto_emergencia_nombre: str = Field(min_length=2, max_length=150)
    contacto_emergencia_parentesco: str = Field(min_length=2, max_length=50)
    contacto_emergencia_telefono: str = Field(min_length=7, max_length=25)
    password: str = Field(min_length=8, max_length=72)

    @field_validator("password")
    @classmethod
    def validar_password(cls, value: str) -> str:
        return validar_contrasena_segura(value)


class UsuarioUpdate(BaseModel):
    """Solo el ADMINISTRADOR puede usar este esquema sobre registros ajenos."""
    id_rol: Optional[int] = None
    tipo_documento: Optional[TipoDocumentoUsuario] = None
    numero_documento: Optional[str] = Field(None, min_length=4, max_length=25)
    nombres: Optional[str] = None
    apellidos: Optional[str] = None
    correo_institucional: Optional[EmailStr] = None
    telefono: Optional[str] = None
    edad: Optional[int] = Field(None, ge=14, le=100)
    medio_comunicacion_preferido: Optional[MedioComunicacion] = None
    programa_formacion: Optional[str] = Field(None, min_length=3, max_length=180)
    ficha: Optional[str] = Field(None, min_length=1, max_length=25)
    sede: Optional[str] = Field(None, min_length=2, max_length=100)
    contacto_emergencia_nombre: Optional[str] = Field(None, min_length=2, max_length=150)
    contacto_emergencia_parentesco: Optional[str] = Field(None, min_length=2, max_length=50)
    contacto_emergencia_telefono: Optional[str] = Field(None, min_length=7, max_length=25)
    cargo_especialidad: Optional[str] = None
    activo: Optional[bool] = None

    @model_validator(mode="after")
    def validar_campos_requeridos(self) -> "UsuarioUpdate":
        for campo in (
            "id_rol",
            "tipo_documento",
            "numero_documento",
            "nombres",
            "apellidos",
            "correo_institucional",
            "activo",
        ):
            if campo in self.model_fields_set and getattr(self, campo) is None:
                raise ValueError(f"{campo} no puede ser nulo.")
        return self


class UsuarioPerfilUpdate(BaseModel):
    tipo_documento: Optional[TipoDocumentoUsuario] = None
    numero_documento: Optional[str] = Field(None, min_length=4, max_length=25)
    nombres: Optional[str] = Field(None, min_length=2, max_length=100)
    apellidos: Optional[str] = Field(None, min_length=2, max_length=100)
    correo_institucional: Optional[EmailStr] = None
    telefono: Optional[str] = Field(None, min_length=7, max_length=25)
    edad: Optional[int] = Field(None, ge=14, le=100)
    medio_comunicacion_preferido: Optional[MedioComunicacion] = None
    programa_formacion: Optional[str] = Field(None, min_length=3, max_length=180)
    ficha: Optional[str] = Field(None, min_length=1, max_length=25)
    sede: Optional[str] = Field(None, min_length=2, max_length=100)
    contacto_emergencia_nombre: Optional[str] = Field(None, min_length=2, max_length=150)
    contacto_emergencia_parentesco: Optional[str] = Field(None, min_length=2, max_length=50)
    contacto_emergencia_telefono: Optional[str] = Field(None, min_length=7, max_length=25)

    @model_validator(mode="after")
    def validar_campos_requeridos(self) -> "UsuarioPerfilUpdate":
        for campo in (
            "tipo_documento",
            "numero_documento",
            "nombres",
            "apellidos",
            "correo_institucional",
            "edad",
            "medio_comunicacion_preferido",
            "programa_formacion",
            "ficha",
            "sede",
            "contacto_emergencia_nombre",
            "contacto_emergencia_parentesco",
            "contacto_emergencia_telefono",
        ):
            if campo in self.model_fields_set and getattr(self, campo) is None:
                raise ValueError(f"{campo} no puede ser nulo.")
        return self


class UsuarioOut(BaseModel):
    model_config = {"from_attributes": True}
    id_usuario: int
    id_rol: int
    tipo_documento: str
    numero_documento: str
    nombres: str
    apellidos: str
    correo_institucional: str
    telefono: Optional[str]
    edad: Optional[int]
    medio_comunicacion_preferido: Optional[str]
    programa_formacion: Optional[str]
    ficha: Optional[str]
    sede: Optional[str]
    contacto_emergencia_nombre: Optional[str]
    contacto_emergencia_parentesco: Optional[str]
    contacto_emergencia_telefono: Optional[str]
    cargo_especialidad: Optional[str]
    activo: bool
    fecha_creacion: datetime


class UsuarioPerfilOut(BaseModel):
    model_config = {"from_attributes": True}
    id_usuario: int
    id_rol: int
    tipo_documento: str
    numero_documento: str
    nombres: str
    apellidos: str
    correo_institucional: str
    telefono: Optional[str]
    edad: Optional[int]
    medio_comunicacion_preferido: Optional[str]
    programa_formacion: Optional[str]
    ficha: Optional[str]
    sede: Optional[str]
    contacto_emergencia_nombre: Optional[str]
    contacto_emergencia_parentesco: Optional[str]
    contacto_emergencia_telefono: Optional[str]


# ── Aprendiz ──────────────────────────────────────────────────

class AprendizCreate(BaseModel):
    id_coordinacion: int
    tipo_documento: TipoDocumentoAprendiz
    numero_documento: str = Field(min_length=4, max_length=25)
    nombres: str = Field(min_length=2, max_length=100)
    apellidos: str = Field(min_length=2, max_length=100)
    edad: int = Field(ge=14, le=100)
    correo: Optional[EmailStr] = None
    telefono: Optional[str] = None
    medio_comunicacion_preferido: MedioComunicacion
    programa_formacion: str = Field(min_length=3, max_length=180)
    ficha: str = Field(min_length=1, max_length=25)
    sede: str = Field(min_length=2, max_length=100)
    contacto_emergencia_nombre: str = Field(min_length=2, max_length=150)
    contacto_emergencia_parentesco: str = Field(min_length=2, max_length=50)
    contacto_emergencia_telefono: str = Field(min_length=7, max_length=25)

    @model_validator(mode="after")
    def validar_contacto(self) -> "AprendizCreate":
        if not self.correo and not self.telefono:
            raise ValueError(
                "Se requiere al menos un medio de contacto: correo o teléfono."
            )
        return self


class AprendizUpdate(BaseModel):
    id_coordinacion: Optional[int] = None
    nombres: Optional[str] = None
    apellidos: Optional[str] = None
    edad: Optional[int] = Field(None, ge=14, le=100)
    correo: Optional[EmailStr] = None
    telefono: Optional[str] = None
    medio_comunicacion_preferido: Optional[MedioComunicacion] = None
    programa_formacion: Optional[str] = None
    ficha: Optional[str] = None
    sede: Optional[str] = None
    contacto_emergencia_nombre: Optional[str] = None
    contacto_emergencia_parentesco: Optional[str] = None
    contacto_emergencia_telefono: Optional[str] = None


class AprendizOut(BaseModel):
    model_config = {"from_attributes": True}
    id_aprendiz: int
    id_coordinacion: int
    tipo_documento: str
    numero_documento: str
    nombres: str
    apellidos: str
    edad: int
    correo: Optional[str]
    telefono: Optional[str]
    medio_comunicacion_preferido: str
    programa_formacion: str
    ficha: str
    sede: str
    contacto_emergencia_nombre: str
    contacto_emergencia_parentesco: str
    contacto_emergencia_telefono: str
    fecha_registro: datetime


class AprendizCuentaOut(BaseModel):
    model_config = {"from_attributes": True}
    id_usuario: int
    tipo_documento: str
    numero_documento: str
    nombres: str
    apellidos: str
    correo_institucional: str
    telefono: Optional[str]
    edad: Optional[int]
    programa_formacion: Optional[str]
    ficha: Optional[str]
    sede: Optional[str]
    activo: bool


class DuplicadoCheckResponse(BaseModel):
    existe: bool
    aprendiz: Optional[AprendizOut] = None
    mensaje: str


# ── Atencion ──────────────────────────────────────────────────

class AtencionCreate(BaseModel):
    id_aprendiz: int
    id_coordinacion: int
    fecha_atencion: datetime
    ambito: AmbitoAtencion
    nivel_prioridad: NivelPrioridad = NivelPrioridad.MEDIA
    motivo_consulta: str = Field(min_length=5)
    observaciones: str = Field(min_length=5)


class AtencionUpdate(BaseModel):
    ambito: Optional[AmbitoAtencion] = None
    nivel_prioridad: Optional[NivelPrioridad] = None
    motivo_consulta: Optional[str] = None
    observaciones: Optional[str] = None
    estado_caso: Optional[EstadoCaso] = None


class AtencionOut(BaseModel):
    model_config = {"from_attributes": True}
    id_atencion: int
    codigo_caso: str
    id_aprendiz: int
    id_profesional_responsable: int
    id_coordinacion: int
    fecha_atencion: datetime
    ambito: str
    nivel_prioridad: str
    motivo_consulta: str
    observaciones: str
    estado_caso: str
    fecha_creacion: datetime
    fecha_actualizacion: datetime


class AtencionConHistorial(AtencionOut):
    aprendiz: Optional[AprendizOut] = None
    seguimientos: list["SeguimientoOut"] = []
    citaciones: list["CitacionOut"] = []
    programaciones: list["ProgramacionOut"] = []


# ── Seguimiento ───────────────────────────────────────────────

class SeguimientoCreate(BaseModel):
    id_atencion: int
    fecha_seguimiento: datetime
    tipo_intervencion: TipoIntervencion
    asistio_aprendiz: bool = True
    observaciones: str = Field(min_length=5)
    estado_resultante: EstadoCaso


class SeguimientoOut(BaseModel):
    model_config = {"from_attributes": True}
    id_seguimiento: int
    id_atencion: int
    id_profesional: int
    numero_sesion: int
    fecha_seguimiento: datetime
    tipo_intervencion: str
    asistio_aprendiz: bool
    observaciones: str
    estado_resultante: str
    fecha_registro: datetime


# ── Citacion ──────────────────────────────────────────────────

class CitacionCreate(BaseModel):
    id_atencion: int
    asunto: str = Field(min_length=3, max_length=150)
    contenido_borrador: str = Field(min_length=10)
    canal_contacto: Optional[MedioComunicacion] = None
    correo_destino: Optional[EmailStr] = None


class CitacionUpdate(BaseModel):
    asunto: Optional[str] = None
    contenido_borrador: Optional[str] = None
    canal_contacto: Optional[MedioComunicacion] = None
    correo_destino: Optional[EmailStr] = None


class CitacionEnviarRequest(BaseModel):
    """Acción explícita requerida para disparar el envío de correo."""
    confirmar_envio: bool = Field(
        ...,
        description="Debe ser true para autorizar el envío. Nunca se envía automáticamente."
    )


class CitacionOut(BaseModel):
    model_config = {"from_attributes": True}
    id_citacion: int
    id_atencion: int
    id_profesional: int
    asunto: str
    contenido_borrador: str
    estado_envio: str
    canal_contacto: Optional[str]
    correo_destino: Optional[str]
    fecha_realizacion: Optional[datetime]
    fecha_creacion: datetime


# ── Programacion de Seguimiento ───────────────────────────────

class ProgramacionCreate(BaseModel):
    id_atencion: int
    id_profesional_asignado: int
    fecha_programada: datetime


class ProgramacionCerrar(BaseModel):
    resultado_cierre: str = Field(min_length=5)


class ProgramacionOut(BaseModel):
    model_config = {"from_attributes": True}
    id_programacion: int
    id_atencion: int
    id_profesional_asignado: int
    id_profesional_cierre: Optional[int]
    fecha_programada: datetime
    estado_programacion: str
    fecha_cierre: Optional[datetime]
    resultado_cierre: Optional[str]
    email_recordatorio_enviado: bool
    fecha_creacion: datetime


# ── Agenda y solicitudes de cita ─────────────────────────────

class ProfesionalCitasOut(BaseModel):
    id_usuario: int
    nombres: str
    apellidos: str
    cargo_especialidad: Optional[str] = None


class DisponibilidadCreate(BaseModel):
    fecha_hora_inicio: datetime
    fecha_hora_fin: datetime

    @model_validator(mode="after")
    def validar_horario(self) -> "DisponibilidadCreate":
        if (
            self.fecha_hora_inicio.tzinfo is None
            or self.fecha_hora_inicio.utcoffset() is None
            or self.fecha_hora_fin.tzinfo is None
            or self.fecha_hora_fin.utcoffset() is None
        ):
            raise ValueError("Las fechas deben incluir zona horaria.")
        if self.fecha_hora_fin <= self.fecha_hora_inicio:
            raise ValueError("La hora de fin debe ser posterior a la de inicio.")
        if self.fecha_hora_inicio <= datetime.now().astimezone():
            raise ValueError("La disponibilidad debe ser futura.")
        return self


class DisponibilidadOut(BaseModel):
    id_disponibilidad: int
    id_profesional: int
    fecha_hora_inicio: datetime
    fecha_hora_fin: datetime


class SolicitudCitaCreate(BaseModel):
    id_disponibilidad: int
    motivo: str = Field(min_length=10, max_length=2000)
    telefono: str = Field(min_length=7, max_length=25)
    programa_formacion: str = Field(min_length=3, max_length=180)
    ficha: str = Field(min_length=1, max_length=25)


class SolicitudCitaEstadoUpdate(BaseModel):
    estado: Literal["CONFIRMADA", "RECHAZADA"]


class SolicitudCitaOut(BaseModel):
    id_solicitud: int
    id_disponibilidad: int
    nombre_aprendiz: str
    tipo_documento: str
    numero_documento: str
    correo_institucional: str
    telefono: str
    programa_formacion: str
    ficha: str
    nombre_profesional: str
    cargo_especialidad: Optional[str] = None
    fecha_hora_inicio: datetime
    fecha_hora_fin: datetime
    motivo: str
    estado: str
    fecha_solicitud: datetime
    fecha_respuesta: Optional[datetime] = None


class ApunteCitaCreate(BaseModel):
    contenido: str = Field(min_length=10, max_length=5000)

    @field_validator("contenido")
    @classmethod
    def contenido_no_vacio(cls, value: str) -> str:
        contenido = value.strip()
        if not contenido:
            raise ValueError("El apunte no puede estar vacío.")
        return contenido


class ApunteCitaOut(BaseModel):
    model_config = {"from_attributes": True}
    id_apunte: int
    id_solicitud: int
    id_profesional: int
    contenido: str
    fecha_registro: datetime


class CitaHistorialOut(BaseModel):
    model_config = {"from_attributes": True}
    id_solicitud: int
    fecha_hora_inicio: datetime
    fecha_hora_fin: datetime
    motivo: str
    apuntes: list[ApunteCitaOut]


class HistorialPacienteOut(BaseModel):
    nombre_aprendiz: str
    tipo_documento: str
    numero_documento: str
    citas: list[CitaHistorialOut]


# ── Métricas / Indicadores ────────────────────────────────────

class MetricasResponse(BaseModel):
    identificada: int
    contactada: int
    en_seguimiento: int
    pendiente_seguimiento: int
    cerrada: int
    remitida: int
    total: int
    vencidos: int


# ── Auditoría ─────────────────────────────────────────────────

class AuditoriaOut(BaseModel):
    model_config = {"from_attributes": True}
    id_auditoria: int
    id_usuario: Optional[int]
    entidad_afectada: str
    id_registro_afectado: str
    accion: str
    datos_anteriores: Optional[Any]
    datos_nuevos: Optional[Any]
    ip_origen: Optional[str]
    fecha_evento: datetime
