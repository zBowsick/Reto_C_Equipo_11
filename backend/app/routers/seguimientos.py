"""
Módulo Seguimientos y Programación.
Cubre: HU-03, PBI010, PBI011, PA-03
Reglas: orden cronológico, autoría del profesional, gestión de estados.
"""
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_

from app.database import get_db
from app.models import (
    Seguimiento, ProgramacionSeguimiento, Atencion,
    Usuario, Rol, RolNombre, EstadoCaso, EstadoProgramacion
)
from app.schemas import (
    SeguimientoCreate, SeguimientoOut,
    ProgramacionCreate, ProgramacionCerrar, ProgramacionOut,
)
from app.security import get_current_user, require_cualquier_rol
from app.services.auditoria_service import registrar_auditoria

router = APIRouter(tags=["Seguimientos"])


# ── Seguimientos ─────────────────────────────────────────────

@router.post(
    "/seguimientos",
    response_model=SeguimientoOut,
    status_code=status.HTTP_201_CREATED,
    summary="Registrar seguimiento (PA-03)",
)
async def registrar_seguimiento(
    request: Request,
    body: SeguimientoCreate,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(require_cualquier_rol),
):
    """
    Registra una sesión de seguimiento y actualiza el estado de la atención.
    numero_sesion se calcula automáticamente garantizando el orden cronológico.
    Si asistio_aprendiz=False → estado PENDIENTE_SEGUIMIENTO.
    """
    at_res = await db.execute(
        select(Atencion).where(Atencion.id_atencion == body.id_atencion)
    )
    atencion = at_res.scalar_one_or_none()
    if not atencion:
        raise HTTPException(status_code=404, detail="Atención no encontrada.")

    # Número de sesión incremental
    max_res = await db.execute(
        select(func.max(Seguimiento.numero_sesion)).where(
            Seguimiento.id_atencion == body.id_atencion
        )
    )
    ultimo = max_res.scalar() or 0
    numero_sesion = ultimo + 1

    # Si no asistió → forzar estado PENDIENTE_SEGUIMIENTO
    estado_resultante = body.estado_resultante
    if not body.asistio_aprendiz:
        estado_resultante = EstadoCaso.PENDIENTE_SEGUIMIENTO

    seguimiento = Seguimiento(
        id_atencion=body.id_atencion,
        id_profesional=current_user.id_usuario,
        numero_sesion=numero_sesion,
        fecha_seguimiento=body.fecha_seguimiento,
        tipo_intervencion=body.tipo_intervencion,
        asistio_aprendiz=body.asistio_aprendiz,
        observaciones=body.observaciones,
        estado_resultante=estado_resultante,
    )
    db.add(seguimiento)

    # Actualizar estado de la atención
    atencion.estado_caso = estado_resultante
    atencion.fecha_actualizacion = datetime.now()

    await db.flush()
    await registrar_auditoria(
        db=db,
        id_usuario=current_user.id_usuario,
        entidad="SEGUIMIENTO",
        id_registro=str(seguimiento.id_seguimiento),
        accion="INSERT",
        datos_nuevos={**body.model_dump(mode="json"), "numero_sesion": numero_sesion},
        ip=request.client.host if request.client else None,
    )
    await db.commit()
    await db.refresh(seguimiento)
    return seguimiento


@router.get("/seguimientos", response_model=list[SeguimientoOut], summary="Listar seguimientos")
async def listar_seguimientos(
    id_atencion: int | None = None,
    id_profesional: int | None = None,
    pagina: int = Query(1, ge=1),
    tamano: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(require_cualquier_rol),
):
    rol_res = await db.execute(select(Rol).where(Rol.id_rol == current_user.id_rol))
    rol = rol_res.scalar_one()

    query = select(Seguimiento).order_by(Seguimiento.numero_sesion)
    if id_atencion:
        query = query.where(Seguimiento.id_atencion == id_atencion)
    if rol.nombre == RolNombre.PROFESIONAL_PSICOSOCIAL:
        query = query.where(Seguimiento.id_profesional == current_user.id_usuario)
    elif id_profesional:
        query = query.where(Seguimiento.id_profesional == id_profesional)
    query = query.offset((pagina - 1) * tamano).limit(tamano)
    result = await db.execute(query)
    return result.scalars().all()


# ── Programación de Seguimientos ─────────────────────────────

@router.post(
    "/programaciones",
    response_model=ProgramacionOut,
    status_code=status.HTTP_201_CREATED,
    summary="Programar próxima sesión (PBI011)",
)
async def programar_seguimiento(
    request: Request,
    body: ProgramacionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(require_cualquier_rol),
):
    at_res = await db.execute(
        select(Atencion).where(Atencion.id_atencion == body.id_atencion)
    )
    if not at_res.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Atención no encontrada.")

    prog = ProgramacionSeguimiento(**body.model_dump())
    db.add(prog)
    await db.flush()
    await registrar_auditoria(
        db=db,
        id_usuario=current_user.id_usuario,
        entidad="PROGRAMACION_SEGUIMIENTO",
        id_registro=str(prog.id_programacion),
        accion="INSERT",
        datos_nuevos=body.model_dump(mode="json"),
        ip=request.client.host if request.client else None,
    )
    await db.commit()
    await db.refresh(prog)
    return prog


@router.get(
    "/programaciones",
    response_model=list[ProgramacionOut],
    summary="Listar programaciones — incluye vencidos",
)
async def listar_programaciones(
    id_atencion: int | None = None,
    solo_vencidos: bool = False,
    solo_pendientes: bool = False,
    pagina: int = Query(1, ge=1),
    tamano: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    _: Usuario = Depends(require_cualquier_rol),
):
    ahora = datetime.now()
    query = select(ProgramacionSeguimiento)
    if id_atencion:
        query = query.where(ProgramacionSeguimiento.id_atencion == id_atencion)
    if solo_vencidos:
        query = query.where(
            and_(
                ProgramacionSeguimiento.estado_programacion == EstadoProgramacion.PENDIENTE,
                ProgramacionSeguimiento.fecha_programada < ahora,
            )
        )
    if solo_pendientes:
        query = query.where(
            ProgramacionSeguimiento.estado_programacion == EstadoProgramacion.PENDIENTE
        )
    query = query.order_by(ProgramacionSeguimiento.fecha_programada).offset(
        (pagina - 1) * tamano
    ).limit(tamano)
    result = await db.execute(query)
    return result.scalars().all()


@router.post(
    "/programaciones/{id_programacion}/cerrar",
    response_model=ProgramacionOut,
    summary="Marcar sesión como realizada (PBI011 criterio 3–4)",
)
async def cerrar_programacion(
    id_programacion: int,
    request: Request,
    body: ProgramacionCerrar,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(require_cualquier_rol),
):
    result = await db.execute(
        select(ProgramacionSeguimiento).where(
            ProgramacionSeguimiento.id_programacion == id_programacion
        )
    )
    prog = result.scalar_one_or_none()
    if not prog:
        raise HTTPException(status_code=404, detail="Programación no encontrada.")
    if prog.estado_programacion == EstadoProgramacion.REALIZADA:
        raise HTTPException(status_code=400, detail="Ya fue marcada como realizada.")

    datos_antes = {"estado_programacion": prog.estado_programacion}
    prog.estado_programacion = EstadoProgramacion.REALIZADA
    prog.fecha_cierre = datetime.now()
    prog.resultado_cierre = body.resultado_cierre
    prog.id_profesional_cierre = current_user.id_usuario

    await db.flush()
    await registrar_auditoria(
        db=db,
        id_usuario=current_user.id_usuario,
        entidad="PROGRAMACION_SEGUIMIENTO",
        id_registro=str(id_programacion),
        accion="UPDATE",
        datos_anteriores=datos_antes,
        datos_nuevos={"estado_programacion": "REALIZADA", "resultado_cierre": body.resultado_cierre},
        ip=request.client.host if request.client else None,
    )
    await db.commit()
    await db.refresh(prog)
    return prog
