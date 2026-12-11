"""
Módulo Atenciones.
Cubre: HU-01, HU-02, PBI008, PA-01, PA-02, PA-04, PA-06
Genera código_caso consecutivo: PSI-YYYY-NNNN
"""
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.models import Atencion, Aprendiz, Usuario, Rol, RolNombre, EstadoCaso
from app.schemas import AtencionCreate, AtencionUpdate, AtencionOut, AtencionConHistorial
from app.security import get_current_user, require_cualquier_rol
from app.services.auditoria_service import registrar_auditoria

router = APIRouter(prefix="/atenciones", tags=["Atenciones"])


async def _generar_codigo_caso(db: AsyncSession) -> str:
    anio = datetime.now().year
    result = await db.execute(
        select(func.count(Atencion.id_atencion)).where(
            func.extract("year", Atencion.fecha_creacion) == anio
        )
    )
    total = (result.scalar() or 0) + 1
    return f"PSI-{anio}-{str(total).zfill(4)}"


@router.post(
    "/",
    response_model=AtencionOut,
    status_code=status.HTTP_201_CREATED,
    summary="Registrar atención inicial (PA-01)",
)
async def registrar_atencion(
    request: Request,
    body: AtencionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(require_cualquier_rol),
):
    # Verificar aprendiz existe
    ap_res = await db.execute(
        select(Aprendiz).where(Aprendiz.id_aprendiz == body.id_aprendiz)
    )
    if not ap_res.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Aprendiz no encontrado.")

    # Solo PROFESIONAL_PSICOSOCIAL registra atenciones
    rol_res = await db.execute(select(Rol).where(Rol.id_rol == current_user.id_rol))
    rol = rol_res.scalar_one()
    if rol.nombre == RolNombre.COORDINADOR:
        raise HTTPException(
            status_code=403,
            detail="Los coordinadores no pueden registrar atenciones.",
        )

    codigo = await _generar_codigo_caso(db)
    atencion = Atencion(
        **body.model_dump(),
        codigo_caso=codigo,
        id_profesional_responsable=current_user.id_usuario,
    )
    db.add(atencion)
    await db.flush()

    await registrar_auditoria(
        db=db,
        id_usuario=current_user.id_usuario,
        entidad="ATENCION",
        id_registro=str(atencion.id_atencion),
        accion="INSERT",
        datos_nuevos={**body.model_dump(mode="json"), "codigo_caso": codigo},
        ip=request.client.host if request.client else None,
    )
    await db.commit()
    await db.refresh(atencion)
    return atencion


@router.get("/", response_model=list[AtencionOut], summary="Listar atenciones (PA-04)")
async def listar_atenciones(
    id_profesional: int | None = None,
    id_coordinacion: int | None = None,
    estado_caso: EstadoCaso | None = None,
    fecha_desde: datetime | None = None,
    fecha_hasta: datetime | None = None,
    pagina: int = Query(1, ge=1),
    tamano: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(require_cualquier_rol),
):
    """Filtros por profesional, coordinación y período (HU-04, PBI012)."""
    rol_res = await db.execute(select(Rol).where(Rol.id_rol == current_user.id_rol))
    rol = rol_res.scalar_one()

    query = select(Atencion)

    # PROFESIONAL solo ve sus propias atenciones
    if rol.nombre == RolNombre.PROFESIONAL_PSICOSOCIAL:
        query = query.where(Atencion.id_profesional_responsable == current_user.id_usuario)
    elif id_profesional:
        query = query.where(Atencion.id_profesional_responsable == id_profesional)

    if id_coordinacion:
        query = query.where(Atencion.id_coordinacion == id_coordinacion)
    if estado_caso:
        query = query.where(Atencion.estado_caso == estado_caso)
    if fecha_desde:
        query = query.where(Atencion.fecha_atencion >= fecha_desde)
    if fecha_hasta:
        query = query.where(Atencion.fecha_atencion <= fecha_hasta)

    query = query.order_by(Atencion.fecha_atencion.desc()).offset(
        (pagina - 1) * tamano
    ).limit(tamano)
    result = await db.execute(query)
    return result.scalars().all()


@router.get(
    "/{id_atencion}",
    response_model=AtencionConHistorial,
    summary="Ficha completa con historial (PA-02, PA-06)",
)
async def obtener_atencion(
    id_atencion: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(require_cualquier_rol),
):
    result = await db.execute(
        select(Atencion)
        .where(Atencion.id_atencion == id_atencion)
        .options(
            selectinload(Atencion.aprendiz),
            selectinload(Atencion.seguimientos),
            selectinload(Atencion.citaciones),
            selectinload(Atencion.programaciones),
        )
    )
    atencion = result.scalar_one_or_none()
    if not atencion:
        raise HTTPException(status_code=404, detail="Atención no encontrada.")

    # PROFESIONAL no puede ver atenciones de otros (RF-02)
    rol_res = await db.execute(select(Rol).where(Rol.id_rol == current_user.id_rol))
    rol = rol_res.scalar_one()
    if (
        rol.nombre == RolNombre.PROFESIONAL_PSICOSOCIAL
        and atencion.id_profesional_responsable != current_user.id_usuario
    ):
        await registrar_auditoria(
            db=db,
            id_usuario=current_user.id_usuario,
            entidad="ATENCION",
            id_registro=str(id_atencion),
            accion="ACCESO_DENEGADO",
            ip=request.client.host if request.client else None,
        )
        await db.commit()
        raise HTTPException(status_code=403, detail="Acceso denegado.")

    await registrar_auditoria(
        db=db,
        id_usuario=current_user.id_usuario,
        entidad="ATENCION",
        id_registro=str(id_atencion),
        accion="SELECT_HISTORIAL",
        ip=request.client.host if request.client else None,
    )
    await db.commit()
    return atencion


@router.patch("/{id_atencion}", response_model=AtencionOut, summary="Actualizar categoría/estado")
async def actualizar_atencion(
    id_atencion: int,
    request: Request,
    body: AtencionUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(require_cualquier_rol),
):
    result = await db.execute(select(Atencion).where(Atencion.id_atencion == id_atencion))
    atencion = result.scalar_one_or_none()
    if not atencion:
        raise HTTPException(status_code=404, detail="Atención no encontrada.")

    rol_res = await db.execute(select(Rol).where(Rol.id_rol == current_user.id_rol))
    rol = rol_res.scalar_one()

    # Solo ADMINISTRADOR edita atenciones de otros (HU-05)
    if (
        rol.nombre == RolNombre.PROFESIONAL_PSICOSOCIAL
        and atencion.id_profesional_responsable != current_user.id_usuario
    ):
        raise HTTPException(
            status_code=403,
            detail="Solo el administrador puede editar atenciones de otros profesionales.",
        )

    datos_antes = {c.name: str(getattr(atencion, c.name)) for c in atencion.__table__.columns}
    for campo, valor in body.model_dump(exclude_unset=True).items():
        setattr(atencion, campo, valor)
    atencion.fecha_actualizacion = datetime.now()

    await db.flush()
    await registrar_auditoria(
        db=db,
        id_usuario=current_user.id_usuario,
        entidad="ATENCION",
        id_registro=str(id_atencion),
        accion="UPDATE",
        datos_anteriores=datos_antes,
        datos_nuevos=body.model_dump(exclude_unset=True, mode="json"),
        ip=request.client.host if request.client else None,
    )
    await db.commit()
    await db.refresh(atencion)
    return atencion
