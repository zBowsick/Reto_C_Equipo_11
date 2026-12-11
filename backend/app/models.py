"""
Modelos ORM SQLAlchemy — alineados con el diccionario de datos RETO C.
Tablas: ROL, COORDINACION, USUARIO, APRENDIZ, ATENCION,
        SEGUIMIENTO, CITACION_COMUNICACION, PROGRAMACION_SEGUIMIENTO, AUDITORIA
"""
from __future__ import annotations
import enum
from datetime import datetime
from typing import Optional

from sqlalchemy import (
    BigInteger, Boolean, CheckConstraint, DateTime,
    ForeignKey, Index, Integer, SmallInteger, String,
    Text, UniqueConstraint, func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


# ── Enumeraciones Python (espejo de los CHECK en SQL) ────────

class RolNombre(str, enum.Enum):
    ADMINISTRADOR = "ADMINISTRADOR"
    COORDINADOR = "COORDINADOR"
    PROFESIONAL_PSICOSOCIAL = "PROFESIONAL_PSICOSOCIAL"
    APRENDIZ = "APRENDIZ"


class TipoDocumentoUsuario(str, enum.Enum):
    CC = "CC"
    CE = "CE"
    TI = "TI"
    PAS = "PAS"


class TipoDocumentoAprendiz(str, enum.Enum):
    CC = "CC"
    TI = "TI"
    CE = "CE"
    PPT = "PPT"
    PAS = "PAS"


class MedioComunicacion(str, enum.Enum):
    LLAMADA = "LLAMADA"
    WHATSAPP = "WHATSAPP"
    CORREO = "CORREO"
    PRESENCIAL = "PRESENCIAL"


class AmbitoAtencion(str, enum.Enum):
    ACADEMICO = "ACADEMICO"
    PERSONAL = "PERSONAL"


class NivelPrioridad(str, enum.Enum):
    BAJA = "BAJA"
    MEDIA = "MEDIA"
    ALTA = "ALTA"
    CRITICA = "CRITICA"


class EstadoCaso(str, enum.Enum):
    IDENTIFICADA = "IDENTIFICADA"
    CONTACTADA = "CONTACTADA"
    EN_SEGUIMIENTO = "EN_SEGUIMIENTO"
    PENDIENTE_SEGUIMIENTO = "PENDIENTE_SEGUIMIENTO"
    CERRADA = "CERRADA"
    REMITIDA = "REMITIDA"


class TipoIntervencion(str, enum.Enum):
    SESION_INDIVIDUAL = "SESION_INDIVIDUAL"
    ORIENTACION = "ORIENTACION"
    CONTACTO_TELEFONICO = "CONTACTO_TELEFONICO"
    REMISION_EXTERNA = "REMISION_EXTERNA"
    INASISTENCIA = "INASISTENCIA"


class EstadoEnvio(str, enum.Enum):
    BORRADOR = "BORRADOR"
    REALIZADA = "REALIZADA"
    CANCELADA = "CANCELADA"


class EstadoProgramacion(str, enum.Enum):
    PENDIENTE = "PENDIENTE"
    REALIZADA = "REALIZADA"
    VENCIDA = "VENCIDA"
    CANCELADA = "CANCELADA"


class AccionAuditoria(str, enum.Enum):
    INSERT = "INSERT"
    UPDATE = "UPDATE"
    DELETE = "DELETE"
    SELECT_HISTORIAL = "SELECT_HISTORIAL"
    ACCESO_DENEGADO = "ACCESO_DENEGADO"
    EXPORTACION = "EXPORTACION"
    LOGIN = "LOGIN"
    LOGOUT = "LOGOUT"
    EMAIL_ENVIADO = "EMAIL_ENVIADO"


# ── ORM: Rol ─────────────────────────────────────────────────

class Rol(Base):
    __tablename__ = "rol"

    id_rol: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    nombre: Mapped[str] = mapped_column(String(50), nullable=False, unique=True)
    descripcion: Mapped[str] = mapped_column(String(255), nullable=False)

    usuarios: Mapped[list["Usuario"]] = relationship("Usuario", back_populates="rol")


# ── ORM: Coordinacion ────────────────────────────────────────

class Coordinacion(Base):
    __tablename__ = "coordinacion"

    id_coordinacion: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    codigo: Mapped[str] = mapped_column(String(20), nullable=False, unique=True)
    nombre: Mapped[str] = mapped_column(String(150), nullable=False, unique=True)
    sede: Mapped[str] = mapped_column(String(100), nullable=False)
    estado: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    fecha_creacion: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.current_timestamp()
    )

    aprendices: Mapped[list["Aprendiz"]] = relationship("Aprendiz", back_populates="coordinacion")
    atenciones: Mapped[list["Atencion"]] = relationship("Atencion", back_populates="coordinacion")


# ── ORM: Usuario ─────────────────────────────────────────────

class Usuario(Base):
    __tablename__ = "usuario"

    id_usuario: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    id_rol: Mapped[int] = mapped_column(Integer, ForeignKey("rol.id_rol"), nullable=False)
    tipo_documento: Mapped[str] = mapped_column(String(10), nullable=False)
    numero_documento: Mapped[str] = mapped_column(String(25), nullable=False, unique=True)
    nombres: Mapped[str] = mapped_column(String(100), nullable=False)
    apellidos: Mapped[str] = mapped_column(String(100), nullable=False)
    correo_institucional: Mapped[str] = mapped_column(String(150), nullable=False, unique=True)
    telefono: Mapped[Optional[str]] = mapped_column(String(25))
    edad: Mapped[Optional[int]] = mapped_column(SmallInteger)
    medio_comunicacion_preferido: Mapped[Optional[str]] = mapped_column(String(30))
    programa_formacion: Mapped[Optional[str]] = mapped_column(String(180))
    ficha: Mapped[Optional[str]] = mapped_column(String(25))
    sede: Mapped[Optional[str]] = mapped_column(String(100))
    contacto_emergencia_nombre: Mapped[Optional[str]] = mapped_column(String(150))
    contacto_emergencia_parentesco: Mapped[Optional[str]] = mapped_column(String(50))
    contacto_emergencia_telefono: Mapped[Optional[str]] = mapped_column(String(25))
    cargo_especialidad: Mapped[Optional[str]] = mapped_column(String(100))
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    activo: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    fecha_creacion: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.current_timestamp()
    )

    rol: Mapped["Rol"] = relationship("Rol", back_populates="usuarios")
    atenciones_responsable: Mapped[list["Atencion"]] = relationship(
        "Atencion", back_populates="profesional_responsable",
        foreign_keys="Atencion.id_profesional_responsable"
    )
    seguimientos: Mapped[list["Seguimiento"]] = relationship(
        "Seguimiento", back_populates="profesional",
        foreign_keys="Seguimiento.id_profesional"
    )
    auditorias: Mapped[list["Auditoria"]] = relationship("Auditoria", back_populates="usuario")

    __table_args__ = (
        CheckConstraint(
            "edad IS NULL OR edad BETWEEN 14 AND 100",
            name="chk_usuario_edad",
        ),
        CheckConstraint(
            "medio_comunicacion_preferido IS NULL OR medio_comunicacion_preferido "
            "IN ('LLAMADA','WHATSAPP','CORREO','PRESENCIAL')",
            name="chk_usuario_medio_comunicacion",
        ),
    )


# ── ORM: Aprendiz ────────────────────────────────────────────

class Aprendiz(Base):
    __tablename__ = "aprendiz"

    id_aprendiz: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    id_coordinacion: Mapped[int] = mapped_column(
        Integer, ForeignKey("coordinacion.id_coordinacion"), nullable=False
    )
    tipo_documento: Mapped[str] = mapped_column(String(10), nullable=False)
    numero_documento: Mapped[str] = mapped_column(String(25), nullable=False)
    nombres: Mapped[str] = mapped_column(String(100), nullable=False)
    apellidos: Mapped[str] = mapped_column(String(100), nullable=False)
    edad: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    correo: Mapped[Optional[str]] = mapped_column(String(150))
    telefono: Mapped[Optional[str]] = mapped_column(String(25))
    medio_comunicacion_preferido: Mapped[str] = mapped_column(String(30), nullable=False)
    programa_formacion: Mapped[str] = mapped_column(String(180), nullable=False)
    ficha: Mapped[str] = mapped_column(String(25), nullable=False)
    sede: Mapped[str] = mapped_column(String(100), nullable=False)
    contacto_emergencia_nombre: Mapped[str] = mapped_column(String(150), nullable=False)
    contacto_emergencia_parentesco: Mapped[str] = mapped_column(String(50), nullable=False)
    contacto_emergencia_telefono: Mapped[str] = mapped_column(String(25), nullable=False)
    fecha_registro: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.current_timestamp()
    )

    coordinacion: Mapped["Coordinacion"] = relationship("Coordinacion", back_populates="aprendices")
    atenciones: Mapped[list["Atencion"]] = relationship(
        "Atencion", back_populates="aprendiz",
        order_by="Atencion.fecha_atencion.desc()"
    )

    __table_args__ = (
        UniqueConstraint("tipo_documento", "numero_documento", name="uq_aprendiz_documento"),
        CheckConstraint("correo IS NOT NULL OR telefono IS NOT NULL", name="chk_aprendiz_contacto"),
    )


# ── ORM: Atencion ────────────────────────────────────────────

class Atencion(Base):
    __tablename__ = "atencion"

    id_atencion: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    codigo_caso: Mapped[str] = mapped_column(String(25), nullable=False, unique=True)
    id_aprendiz: Mapped[int] = mapped_column(
        Integer, ForeignKey("aprendiz.id_aprendiz"), nullable=False
    )
    id_profesional_responsable: Mapped[int] = mapped_column(
        Integer, ForeignKey("usuario.id_usuario"), nullable=False
    )
    id_coordinacion: Mapped[int] = mapped_column(
        Integer, ForeignKey("coordinacion.id_coordinacion"), nullable=False
    )
    fecha_atencion: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    ambito: Mapped[str] = mapped_column(String(20), nullable=False)
    nivel_prioridad: Mapped[str] = mapped_column(String(15), nullable=False, default="MEDIA")
    motivo_consulta: Mapped[str] = mapped_column(Text, nullable=False)
    observaciones: Mapped[str] = mapped_column(Text, nullable=False)
    estado_caso: Mapped[str] = mapped_column(String(25), nullable=False, default="IDENTIFICADA")
    fecha_creacion: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.current_timestamp()
    )
    fecha_actualizacion: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.current_timestamp()
    )

    aprendiz: Mapped["Aprendiz"] = relationship("Aprendiz", back_populates="atenciones")
    profesional_responsable: Mapped["Usuario"] = relationship(
        "Usuario", back_populates="atenciones_responsable",
        foreign_keys=[id_profesional_responsable]
    )
    coordinacion: Mapped["Coordinacion"] = relationship("Coordinacion", back_populates="atenciones")
    seguimientos: Mapped[list["Seguimiento"]] = relationship(
        "Seguimiento", back_populates="atencion",
        order_by="Seguimiento.numero_sesion"
    )
    citaciones: Mapped[list["CitacionComunicacion"]] = relationship(
        "CitacionComunicacion", back_populates="atencion"
    )
    programaciones: Mapped[list["ProgramacionSeguimiento"]] = relationship(
        "ProgramacionSeguimiento", back_populates="atencion"
    )


# ── ORM: Seguimiento ─────────────────────────────────────────

class Seguimiento(Base):
    __tablename__ = "seguimiento"

    id_seguimiento: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    id_atencion: Mapped[int] = mapped_column(
        Integer, ForeignKey("atencion.id_atencion", ondelete="CASCADE"), nullable=False
    )
    id_profesional: Mapped[int] = mapped_column(
        Integer, ForeignKey("usuario.id_usuario"), nullable=False
    )
    numero_sesion: Mapped[int] = mapped_column(Integer, nullable=False)
    fecha_seguimiento: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    tipo_intervencion: Mapped[str] = mapped_column(String(50), nullable=False)
    asistio_aprendiz: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    observaciones: Mapped[str] = mapped_column(Text, nullable=False)
    estado_resultante: Mapped[str] = mapped_column(String(25), nullable=False)
    fecha_registro: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.current_timestamp()
    )

    atencion: Mapped["Atencion"] = relationship("Atencion", back_populates="seguimientos")
    profesional: Mapped["Usuario"] = relationship(
        "Usuario", back_populates="seguimientos",
        foreign_keys=[id_profesional]
    )

    __table_args__ = (
        UniqueConstraint("id_atencion", "numero_sesion", name="uq_seguimiento_orden"),
    )


# ── ORM: CitacionComunicacion ────────────────────────────────

class CitacionComunicacion(Base):
    __tablename__ = "citacion_comunicacion"

    id_citacion: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    id_atencion: Mapped[int] = mapped_column(
        Integer, ForeignKey("atencion.id_atencion", ondelete="CASCADE"), nullable=False
    )
    id_profesional: Mapped[int] = mapped_column(
        Integer, ForeignKey("usuario.id_usuario"), nullable=False
    )
    asunto: Mapped[str] = mapped_column(String(150), nullable=False)
    contenido_borrador: Mapped[str] = mapped_column(Text, nullable=False)
    estado_envio: Mapped[str] = mapped_column(String(20), nullable=False, default="BORRADOR")
    canal_contacto: Mapped[Optional[str]] = mapped_column(String(30))
    correo_destino: Mapped[Optional[str]] = mapped_column(String(150))
    fecha_realizacion: Mapped[Optional[datetime]] = mapped_column(DateTime)
    fecha_creacion: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.current_timestamp()
    )

    atencion: Mapped["Atencion"] = relationship("Atencion", back_populates="citaciones")
    profesional: Mapped["Usuario"] = relationship("Usuario", foreign_keys=[id_profesional])


# ── ORM: ProgramacionSeguimiento ────────────────────────────

class ProgramacionSeguimiento(Base):
    __tablename__ = "programacion_seguimiento"

    id_programacion: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    id_atencion: Mapped[int] = mapped_column(
        Integer, ForeignKey("atencion.id_atencion", ondelete="CASCADE"), nullable=False
    )
    id_profesional_asignado: Mapped[int] = mapped_column(
        Integer, ForeignKey("usuario.id_usuario"), nullable=False
    )
    id_profesional_cierre: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("usuario.id_usuario")
    )
    fecha_programada: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    estado_programacion: Mapped[str] = mapped_column(String(20), nullable=False, default="PENDIENTE")
    fecha_cierre: Mapped[Optional[datetime]] = mapped_column(DateTime)
    resultado_cierre: Mapped[Optional[str]] = mapped_column(Text)
    email_recordatorio_enviado: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    fecha_creacion: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.current_timestamp()
    )

    atencion: Mapped["Atencion"] = relationship("Atencion", back_populates="programaciones")
    profesional_asignado: Mapped["Usuario"] = relationship(
        "Usuario", foreign_keys=[id_profesional_asignado]
    )
    profesional_cierre: Mapped[Optional["Usuario"]] = relationship(
        "Usuario", foreign_keys=[id_profesional_cierre]
    )


# ── ORM: Auditoria ───────────────────────────────────────────

class Auditoria(Base):
    __tablename__ = "auditoria"

    id_auditoria: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    id_usuario: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("usuario.id_usuario", ondelete="SET NULL")
    )
    entidad_afectada: Mapped[str] = mapped_column(String(60), nullable=False)
    id_registro_afectado: Mapped[str] = mapped_column(String(50), nullable=False)
    accion: Mapped[str] = mapped_column(String(30), nullable=False)
    datos_anteriores: Mapped[Optional[dict]] = mapped_column(JSONB)
    datos_nuevos: Mapped[Optional[dict]] = mapped_column(JSONB)
    ip_origen: Mapped[Optional[str]] = mapped_column(String(45))
    user_agent: Mapped[Optional[str]] = mapped_column(Text)
    fecha_evento: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.current_timestamp()
    )

    usuario: Mapped[Optional["Usuario"]] = relationship("Usuario", back_populates="auditorias")


# ── ORM: Agenda de citas ──────────────────────────────────────

class DisponibilidadProfesional(Base):
    __tablename__ = "disponibilidad_profesional"

    id_disponibilidad: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    id_profesional: Mapped[int] = mapped_column(
        Integer, ForeignKey("usuario.id_usuario"), nullable=False
    )
    fecha_hora_inicio: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    fecha_hora_fin: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    activo: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    fecha_creacion: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    __table_args__ = (
        CheckConstraint(
            "fecha_hora_fin > fecha_hora_inicio",
            name="chk_disponibilidad_horario",
        ),
        Index(
            "idx_disponibilidad_profesional_inicio",
            "id_profesional",
            "fecha_hora_inicio",
        ),
    )


class SolicitudCita(Base):
    __tablename__ = "solicitud_cita"

    id_solicitud: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    id_aprendiz: Mapped[int] = mapped_column(
        Integer, ForeignKey("usuario.id_usuario"), nullable=False
    )
    id_profesional: Mapped[int] = mapped_column(
        Integer, ForeignKey("usuario.id_usuario"), nullable=False
    )
    id_disponibilidad: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("disponibilidad_profesional.id_disponibilidad"),
        nullable=False,
    )
    fecha_hora_inicio: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    fecha_hora_fin: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    motivo: Mapped[str] = mapped_column(Text, nullable=False)
    telefono: Mapped[str] = mapped_column(String(25), nullable=False)
    programa_formacion: Mapped[str] = mapped_column(String(180), nullable=False)
    ficha: Mapped[str] = mapped_column(String(25), nullable=False)
    estado: Mapped[str] = mapped_column(String(20), nullable=False, default="PENDIENTE")
    fecha_solicitud: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    fecha_respuesta: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    apuntes: Mapped[list["ApunteCita"]] = relationship(
        "ApunteCita",
        back_populates="solicitud",
        order_by="ApunteCita.fecha_registro",
        cascade="all, delete-orphan",
    )

    __table_args__ = (
        CheckConstraint(
            "estado IN ('PENDIENTE','CONFIRMADA','RECHAZADA','CANCELADA')",
            name="chk_solicitud_cita_estado",
        ),
        Index("idx_solicitud_cita_aprendiz", "id_aprendiz", "fecha_solicitud"),
        Index("idx_solicitud_cita_profesional", "id_profesional", "estado"),
    )


class ApunteCita(Base):
    __tablename__ = "apunte_cita"

    id_apunte: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    id_solicitud: Mapped[int] = mapped_column(
        Integer, ForeignKey("solicitud_cita.id_solicitud", ondelete="CASCADE"), nullable=False
    )
    id_profesional: Mapped[int] = mapped_column(
        Integer, ForeignKey("usuario.id_usuario"), nullable=False
    )
    contenido: Mapped[str] = mapped_column(Text, nullable=False)
    fecha_registro: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    solicitud: Mapped["SolicitudCita"] = relationship(
        "SolicitudCita", back_populates="apuntes"
    )
