"""Agenda interna de disponibilidad y solicitudes de cita."""
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import aliased, selectinload
from sqlalchemy.sql.elements import ColumnElement

from app.database import get_db
from app.models import (
    DisponibilidadProfesional,
    ApunteCita,
    Rol,
    RolNombre,
    SolicitudCita,
    Usuario,
)
from app.schemas import (
    DisponibilidadCreate,
    DisponibilidadOut,
    ApunteCitaCreate,
    ApunteCitaOut,
    HistorialPacienteOut,
    ProfesionalCitasOut,
    SolicitudCitaCreate,
    SolicitudCitaEstadoUpdate,
    SolicitudCitaOut,
)
from app.security import get_current_user, require_roles
from app.services.auditoria_service import registrar_auditoria

router = APIRouter(prefix="/citas", tags=["Agenda y citas"])
require_aprendiz = require_roles(RolNombre.APRENDIZ)
require_profesional = require_roles(RolNombre.PROFESIONAL_PSICOSOCIAL)
ESTADOS_QUE_RESERVAN = ("PENDIENTE", "CONFIRMADA")


def _solicitud_out(
    solicitud: SolicitudCita,
    aprendiz: Usuario,
    profesional: Usuario,
) -> dict:
    return {
        "id_solicitud": solicitud.id_solicitud,
        "id_disponibilidad": solicitud.id_disponibilidad,
        "nombre_aprendiz": f"{aprendiz.nombres} {aprendiz.apellidos}",
        "tipo_documento": aprendiz.tipo_documento,
        "numero_documento": aprendiz.numero_documento,
        "correo_institucional": aprendiz.correo_institucional,
        "telefono": solicitud.telefono,
        "programa_formacion": solicitud.programa_formacion,
        "ficha": solicitud.ficha,
        "nombre_profesional": f"{profesional.nombres} {profesional.apellidos}",
        "cargo_especialidad": profesional.cargo_especialidad,
        "fecha_hora_inicio": solicitud.fecha_hora_inicio,
        "fecha_hora_fin": solicitud.fecha_hora_fin,
        "motivo": solicitud.motivo,
        "estado": solicitud.estado,
        "fecha_solicitud": solicitud.fecha_solicitud,
        "fecha_respuesta": solicitud.fecha_respuesta,
    }


async def _cargar_solicitudes(
    db: AsyncSession,
    filtro: ColumnElement[bool],
) -> list[dict]:
    aprendiz = aliased(Usuario)
    profesional = aliased(Usuario)
    result = await db.execute(
        select(SolicitudCita, aprendiz, profesional)
        .join(aprendiz, SolicitudCita.id_aprendiz == aprendiz.id_usuario)
        .join(profesional, SolicitudCita.id_profesional == profesional.id_usuario)
        .where(filtro)
        .order_by(SolicitudCita.fecha_hora_inicio.desc())
        .limit(100)
    )
    return [
        _solicitud_out(solicitud, usuario_aprendiz, usuario_profesional)
        for solicitud, usuario_aprendiz, usuario_profesional in result.all()
    ]


@router.get(
    "/profesionales",
    response_model=list[ProfesionalCitasOut],
    summary="Listar especialistas con agenda",
)
async def listar_profesionales(
    db: AsyncSession = Depends(get_db),
    _: Usuario = Depends(require_aprendiz),
):
    result = await db.execute(
        select(Usuario).join(Rol, Usuario.id_rol == Rol.id_rol).where(
            Rol.nombre == RolNombre.PROFESIONAL_PSICOSOCIAL.value,
            Usuario.activo.is_(True),
        ).order_by(Usuario.apellidos, Usuario.nombres)
    )
    return result.scalars().all()


@router.get(
    "/profesionales/{id_profesional}/disponibilidad",
    response_model=list[DisponibilidadOut],
    summary="Consultar horarios disponibles de un especialista",
)
async def listar_horarios_disponibles(
    id_profesional: int,
    db: AsyncSession = Depends(get_db),
    _: Usuario = Depends(require_aprendiz),
):
    profesional = await db.execute(
        select(Usuario.id_usuario)
        .join(Rol, Usuario.id_rol == Rol.id_rol)
        .where(
            Usuario.id_usuario == id_profesional,
            Usuario.activo.is_(True),
            Rol.nombre == RolNombre.PROFESIONAL_PSICOSOCIAL.value,
        )
    )
    if profesional.scalar_one_or_none() is None:
        raise HTTPException(status_code=404, detail="Especialista no encontrado.")

    ocupados = select(SolicitudCita.id_disponibilidad).where(
        SolicitudCita.estado.in_(ESTADOS_QUE_RESERVAN)
    )
    result = await db.execute(
        select(DisponibilidadProfesional)
        .where(
            DisponibilidadProfesional.id_profesional == id_profesional,
            DisponibilidadProfesional.activo.is_(True),
            DisponibilidadProfesional.fecha_hora_inicio > datetime.now(timezone.utc),
            ~DisponibilidadProfesional.id_disponibilidad.in_(ocupados),
        )
        .order_by(DisponibilidadProfesional.fecha_hora_inicio)
    )
    return result.scalars().all()


@router.post(
    "/",
    response_model=SolicitudCitaOut,
    status_code=status.HTTP_201_CREATED,
    summary="Solicitar una cita en un horario disponible",
)
async def solicitar_cita(
    body: SolicitudCitaCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(require_aprendiz),
):
    disponibilidad_result = await db.execute(
        select(DisponibilidadProfesional)
        .where(DisponibilidadProfesional.id_disponibilidad == body.id_disponibilidad)
        .with_for_update()
    )
    disponibilidad = disponibilidad_result.scalar_one_or_none()
    if not disponibilidad or not disponibilidad.activo:
        raise HTTPException(status_code=404, detail="Horario no disponible.")
    if disponibilidad.fecha_hora_inicio <= datetime.now(timezone.utc):
        raise HTTPException(status_code=409, detail="El horario seleccionado ya pasó.")

    ocupada = await db.execute(
        select(SolicitudCita.id_solicitud)
        .where(
            SolicitudCita.id_disponibilidad == disponibilidad.id_disponibilidad,
            SolicitudCita.estado.in_(ESTADOS_QUE_RESERVAN),
        )
        .limit(1)
    )
    if ocupada.scalar_one_or_none() is not None:
        raise HTTPException(status_code=409, detail="Ese horario acaba de ser solicitado.")

    solicitud = SolicitudCita(
        id_aprendiz=current_user.id_usuario,
        id_profesional=disponibilidad.id_profesional,
        id_disponibilidad=disponibilidad.id_disponibilidad,
        fecha_hora_inicio=disponibilidad.fecha_hora_inicio,
        fecha_hora_fin=disponibilidad.fecha_hora_fin,
        motivo=body.motivo,
        telefono=body.telefono,
        programa_formacion=body.programa_formacion,
        ficha=body.ficha,
        estado="PENDIENTE",
    )
    db.add(solicitud)
    await db.flush()
    await registrar_auditoria(
        db=db,
        id_usuario=current_user.id_usuario,
        entidad="SOLICITUD_CITA",
        id_registro=str(solicitud.id_solicitud),
        accion="INSERT",
        datos_nuevos={
            "id_profesional": disponibilidad.id_profesional,
            "estado": solicitud.estado,
        },
        ip=request.client.host if request.client else None,
    )
    await db.commit()
    await db.refresh(solicitud)

    profesional = await db.get(Usuario, disponibilidad.id_profesional)
    if profesional is None:
        raise HTTPException(status_code=500, detail="No se pudo cargar el especialista.")
    return _solicitud_out(solicitud, current_user, profesional)


@router.get(
    "/mis-solicitudes",
    response_model=list[SolicitudCitaOut],
    summary="Consultar mis solicitudes de cita",
)
async def listar_mis_solicitudes(
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(require_aprendiz),
):
    return await _cargar_solicitudes(
        db,
        SolicitudCita.id_aprendiz == current_user.id_usuario,
    )


@router.patch(
    "/mis-solicitudes/{id_solicitud}/cancelar",
    response_model=SolicitudCitaOut,
    summary="Cancelar una solicitud propia",
)
async def cancelar_solicitud(
    id_solicitud: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(require_aprendiz),
):
    result = await db.execute(
        select(SolicitudCita)
        .where(
            SolicitudCita.id_solicitud == id_solicitud,
            SolicitudCita.id_aprendiz == current_user.id_usuario,
        )
        .with_for_update()
    )
    solicitud = result.scalar_one_or_none()
    if not solicitud:
        raise HTTPException(status_code=404, detail="Solicitud no encontrada.")
    if solicitud.estado not in ESTADOS_QUE_RESERVAN:
        raise HTTPException(status_code=409, detail="La solicitud ya no se puede cancelar.")

    solicitud.estado = "CANCELADA"
    solicitud.fecha_respuesta = datetime.now(timezone.utc)
    await registrar_auditoria(
        db=db,
        id_usuario=current_user.id_usuario,
        entidad="SOLICITUD_CITA",
        id_registro=str(solicitud.id_solicitud),
        accion="UPDATE",
        datos_nuevos={"estado": solicitud.estado},
        ip=request.client.host if request.client else None,
    )
    await db.commit()
    await db.refresh(solicitud)
    profesional = await db.get(Usuario, solicitud.id_profesional)
    if profesional is None:
        raise HTTPException(status_code=500, detail="No se pudo cargar el especialista.")
    return _solicitud_out(solicitud, current_user, profesional)


@router.get(
    "/agenda/disponibilidad",
    response_model=list[DisponibilidadOut],
    summary="Consultar mis horarios publicados",
)
async def listar_mi_disponibilidad(
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(require_profesional),
):
    result = await db.execute(
        select(DisponibilidadProfesional)
        .where(
            DisponibilidadProfesional.id_profesional == current_user.id_usuario,
            DisponibilidadProfesional.activo.is_(True),
            DisponibilidadProfesional.fecha_hora_inicio > datetime.now(timezone.utc),
        )
        .order_by(DisponibilidadProfesional.fecha_hora_inicio)
    )
    return result.scalars().all()


@router.post(
    "/agenda/disponibilidad",
    response_model=DisponibilidadOut,
    status_code=status.HTTP_201_CREATED,
    summary="Publicar un horario disponible",
)
async def crear_disponibilidad(
    body: DisponibilidadCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(require_profesional),
):
    await db.execute(
        select(Usuario.id_usuario)
        .where(Usuario.id_usuario == current_user.id_usuario)
        .with_for_update()
    )
    superpuesta = await db.execute(
        select(DisponibilidadProfesional.id_disponibilidad)
        .where(
            DisponibilidadProfesional.id_profesional == current_user.id_usuario,
            DisponibilidadProfesional.activo.is_(True),
            DisponibilidadProfesional.fecha_hora_inicio < body.fecha_hora_fin,
            DisponibilidadProfesional.fecha_hora_fin > body.fecha_hora_inicio,
        )
        .limit(1)
    )
    if superpuesta.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=409,
            detail="El horario se cruza con otra disponibilidad publicada.",
        )

    disponibilidad = DisponibilidadProfesional(
        id_profesional=current_user.id_usuario,
        fecha_hora_inicio=body.fecha_hora_inicio,
        fecha_hora_fin=body.fecha_hora_fin,
    )
    db.add(disponibilidad)
    await db.flush()
    await registrar_auditoria(
        db=db,
        id_usuario=current_user.id_usuario,
        entidad="DISPONIBILIDAD_PROFESIONAL",
        id_registro=str(disponibilidad.id_disponibilidad),
        accion="INSERT",
        datos_nuevos={
            "fecha_hora_inicio": disponibilidad.fecha_hora_inicio.isoformat(),
            "fecha_hora_fin": disponibilidad.fecha_hora_fin.isoformat(),
        },
        ip=request.client.host if request.client else None,
    )
    await db.commit()
    await db.refresh(disponibilidad)
    return disponibilidad


@router.patch(
    "/agenda/disponibilidad/{id_disponibilidad}/desactivar",
    response_model=DisponibilidadOut,
    summary="Retirar un horario disponible",
)
async def desactivar_disponibilidad(
    id_disponibilidad: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(require_profesional),
):
    result = await db.execute(
        select(DisponibilidadProfesional)
        .where(
            DisponibilidadProfesional.id_disponibilidad == id_disponibilidad,
            DisponibilidadProfesional.id_profesional == current_user.id_usuario,
        )
        .with_for_update()
    )
    disponibilidad = result.scalar_one_or_none()
    if not disponibilidad:
        raise HTTPException(status_code=404, detail="Horario no encontrado.")

    solicitud_activa = await db.execute(
        select(SolicitudCita.id_solicitud)
        .where(
            SolicitudCita.id_disponibilidad == id_disponibilidad,
            SolicitudCita.estado.in_(ESTADOS_QUE_RESERVAN),
        )
        .limit(1)
    )
    if solicitud_activa.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=409,
            detail="No puedes retirar un horario con una cita pendiente o confirmada.",
        )

    disponibilidad.activo = False
    await registrar_auditoria(
        db=db,
        id_usuario=current_user.id_usuario,
        entidad="DISPONIBILIDAD_PROFESIONAL",
        id_registro=str(id_disponibilidad),
        accion="UPDATE",
        datos_nuevos={"activo": False},
        ip=request.client.host if request.client else None,
    )
    await db.commit()
    await db.refresh(disponibilidad)
    return disponibilidad


@router.get(
    "/agenda/solicitudes",
    response_model=list[SolicitudCitaOut],
    summary="Consultar solicitudes recibidas",
)
async def listar_solicitudes_recibidas(
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(require_profesional),
):
    return await _cargar_solicitudes(
        db,
        SolicitudCita.id_profesional == current_user.id_usuario,
    )


@router.patch(
    "/agenda/solicitudes/{id_solicitud}",
    response_model=SolicitudCitaOut,
    summary="Confirmar o rechazar una solicitud",
)
async def responder_solicitud(
    id_solicitud: int,
    body: SolicitudCitaEstadoUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(require_profesional),
):
    result = await db.execute(
        select(SolicitudCita)
        .where(
            SolicitudCita.id_solicitud == id_solicitud,
            SolicitudCita.id_profesional == current_user.id_usuario,
        )
        .with_for_update()
    )
    solicitud = result.scalar_one_or_none()
    if not solicitud:
        raise HTTPException(status_code=404, detail="Solicitud no encontrada.")
    if solicitud.estado != "PENDIENTE":
        raise HTTPException(status_code=409, detail="La solicitud ya fue respondida.")

    solicitud.estado = body.estado
    solicitud.fecha_respuesta = datetime.now(timezone.utc)
    await registrar_auditoria(
        db=db,
        id_usuario=current_user.id_usuario,
        entidad="SOLICITUD_CITA",
        id_registro=str(id_solicitud),
        accion="UPDATE",
        datos_nuevos={"estado": solicitud.estado},
        ip=request.client.host if request.client else None,
    )
    await db.commit()
    await db.refresh(solicitud)
    aprendiz = await db.get(Usuario, solicitud.id_aprendiz)
    if aprendiz is None:
        raise HTTPException(status_code=500, detail="No se pudo cargar el aprendiz.")
    return _solicitud_out(solicitud, aprendiz, current_user)


@router.get(
    "/agenda/solicitudes/{id_solicitud}/historial",
    response_model=HistorialPacienteOut,
    summary="Consultar historial de citas y apuntes del paciente",
)
async def obtener_historial_paciente(
    id_solicitud: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(require_profesional),
):
    solicitud_result = await db.execute(
        select(SolicitudCita).where(
            SolicitudCita.id_solicitud == id_solicitud,
            SolicitudCita.id_profesional == current_user.id_usuario,
            SolicitudCita.estado == "CONFIRMADA",
        )
    )
    solicitud_inicial = solicitud_result.scalar_one_or_none()
    if not solicitud_inicial:
        raise HTTPException(status_code=404, detail="Historial no encontrado.")

    aprendiz = await db.get(Usuario, solicitud_inicial.id_aprendiz)
    if not aprendiz:
        raise HTTPException(status_code=404, detail="Paciente no encontrado.")

    citas_result = await db.execute(
        select(SolicitudCita)
        .where(
            SolicitudCita.id_aprendiz == solicitud_inicial.id_aprendiz,
            SolicitudCita.id_profesional == current_user.id_usuario,
            SolicitudCita.estado == "CONFIRMADA",
        )
        .options(selectinload(SolicitudCita.apuntes))
        .order_by(SolicitudCita.fecha_hora_inicio.desc())
    )
    citas = citas_result.scalars().all()

    await registrar_auditoria(
        db=db,
        id_usuario=current_user.id_usuario,
        entidad="HISTORIAL_CITAS",
        id_registro=str(solicitud_inicial.id_aprendiz),
        accion="SELECT_HISTORIAL",
        ip=request.client.host if request.client else None,
    )
    await db.commit()
    return {
        "nombre_aprendiz": f"{aprendiz.nombres} {aprendiz.apellidos}",
        "tipo_documento": aprendiz.tipo_documento,
        "numero_documento": aprendiz.numero_documento,
        "citas": citas,
    }


@router.post(
    "/agenda/solicitudes/{id_solicitud}/apuntes",
    response_model=ApunteCitaOut,
    status_code=status.HTTP_201_CREATED,
    summary="Agregar un apunte a una cita confirmada",
)
async def agregar_apunte_cita(
    id_solicitud: int,
    body: ApunteCitaCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(require_profesional),
):
    solicitud_result = await db.execute(
        select(SolicitudCita)
        .where(
            SolicitudCita.id_solicitud == id_solicitud,
            SolicitudCita.id_profesional == current_user.id_usuario,
            SolicitudCita.estado == "CONFIRMADA",
        )
        .with_for_update()
    )
    solicitud = solicitud_result.scalar_one_or_none()
    if not solicitud:
        raise HTTPException(status_code=404, detail="Cita confirmada no encontrada.")

    apunte = ApunteCita(
        id_solicitud=id_solicitud,
        id_profesional=current_user.id_usuario,
        contenido=body.contenido,
    )
    db.add(apunte)
    await db.flush()
    await registrar_auditoria(
        db=db,
        id_usuario=current_user.id_usuario,
        entidad="APUNTE_CITA",
        id_registro=str(apunte.id_apunte),
        accion="INSERT",
        datos_nuevos={
            "id_solicitud": id_solicitud,
            "id_profesional": current_user.id_usuario,
        },
        ip=request.client.host if request.client else None,
    )
    await db.commit()
    await db.refresh(apunte)
    return apunte
