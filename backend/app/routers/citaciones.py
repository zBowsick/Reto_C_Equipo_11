"""
Módulo Citaciones / Comunicaciones.
Cubre: PBI009
Regla crítica: NUNCA se envía correo sin acción explícita del usuario.
"""
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.models import CitacionComunicacion, Atencion, Aprendiz, Usuario, Coordinacion
from app.schemas import CitacionCreate, CitacionUpdate, CitacionOut, CitacionEnviarRequest
from app.security import get_current_user, require_cualquier_rol
from app.services.auditoria_service import registrar_auditoria
from app.services.correo_service import enviar_correo, construir_html_citacion

router = APIRouter(prefix="/citaciones", tags=["Citaciones y Comunicaciones"])


@router.post(
    "/",
    response_model=CitacionOut,
    status_code=status.HTTP_201_CREATED,
    summary="Crear borrador de citación (no envía correo)",
)
async def crear_borrador(
    body: CitacionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(require_cualquier_rol),
):
    """
    Genera un borrador precargado con nombre del aprendiz y coordinación.
    El correo NO se envía aquí — requiere acción explícita posterior.
    """
    at_res = await db.execute(
        select(Atencion).where(Atencion.id_atencion == body.id_atencion)
    )
    atencion = at_res.scalar_one_or_none()
    if not atencion:
        raise HTTPException(status_code=404, detail="Atención no encontrada.")

    citacion = CitacionComunicacion(
        **body.model_dump(),
        id_profesional=current_user.id_usuario,
        estado_envio="BORRADOR",
    )
    db.add(citacion)
    await db.commit()
    await db.refresh(citacion)
    return citacion


@router.patch("/{id_citacion}", response_model=CitacionOut, summary="Editar borrador")
async def editar_borrador(
    id_citacion: int,
    body: CitacionUpdate,
    db: AsyncSession = Depends(get_db),
    _: Usuario = Depends(require_cualquier_rol),
):
    result = await db.execute(
        select(CitacionComunicacion).where(CitacionComunicacion.id_citacion == id_citacion)
    )
    cit = result.scalar_one_or_none()
    if not cit:
        raise HTTPException(status_code=404, detail="Citación no encontrada.")
    if cit.estado_envio == "REALIZADA":
        raise HTTPException(status_code=400, detail="No se puede editar una citación ya realizada.")

    for campo, valor in body.model_dump(exclude_unset=True).items():
        setattr(cit, campo, valor)
    await db.commit()
    await db.refresh(cit)
    return cit


@router.post(
    "/{id_citacion}/enviar",
    response_model=CitacionOut,
    summary="Enviar correo (requiere confirmación explícita — PBI009 criterio 3)",
)
async def enviar_citacion(
    id_citacion: int,
    request: Request,
    body: CitacionEnviarRequest,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(require_cualquier_rol),
):
    """
    NUNCA envía sin confirmar_envio=true.
    Registra fecha, canal y estado al completarse.
    """
    if not body.confirmar_envio:
        raise HTTPException(
            status_code=400,
            detail="Debe confirmar el envío explícitamente (confirmar_envio=true).",
        )

    result = await db.execute(
        select(CitacionComunicacion).where(CitacionComunicacion.id_citacion == id_citacion)
    )
    cit = result.scalar_one_or_none()
    if not cit:
        raise HTTPException(status_code=404, detail="Citación no encontrada.")
    if cit.estado_envio == "REALIZADA":
        raise HTTPException(status_code=400, detail="Ya fue enviada.")

    # Cargar aprendiz y coordinación
    at_res = await db.execute(select(Atencion).where(Atencion.id_atencion == cit.id_atencion))
    atencion = at_res.scalar_one_or_none()

    ap_res = await db.execute(
        select(Aprendiz).where(Aprendiz.id_aprendiz == atencion.id_aprendiz)
    ) if atencion else None
    aprendiz = ap_res.scalar_one_or_none() if ap_res else None

    coord_res = await db.execute(
        select(Coordinacion).where(Coordinacion.id_coordinacion == atencion.id_coordinacion)
    ) if atencion else None
    coordinacion = coord_res.scalar_one_or_none() if coord_res else None

    destino = cit.correo_destino or (aprendiz.correo if aprendiz else None)
    if not destino:
        raise HTTPException(
            status_code=400,
            detail="No hay dirección de correo destino disponible.",
        )

    html = construir_html_citacion(
        nombre_aprendiz=f"{aprendiz.nombres} {aprendiz.apellidos}" if aprendiz else "Aprendiz",
        coordinacion=coordinacion.nombre if coordinacion else "SENA",
        cuerpo=cit.contenido_borrador,
    )

    exito = await enviar_correo(
        destino=destino,
        asunto=cit.asunto,
        cuerpo_html=html,
    )

    cit.estado_envio = "REALIZADA" if exito else "CANCELADA"
    cit.fecha_realizacion = datetime.now()
    cit.canal_contacto = cit.canal_contacto or "CORREO"
    cit.correo_destino = destino

    await db.flush()
    await registrar_auditoria(
        db=db,
        id_usuario=current_user.id_usuario,
        entidad="CITACION_COMUNICACION",
        id_registro=str(id_citacion),
        accion="EMAIL_ENVIADO",
        datos_nuevos={"destino": destino, "exito": exito},
        ip=request.client.host if request.client else None,
    )
    await db.commit()
    await db.refresh(cit)
    return cit


@router.get("/{id_atencion_ref}", response_model=list[CitacionOut])
async def listar_citaciones(
    id_atencion_ref: int,
    db: AsyncSession = Depends(get_db),
    _: Usuario = Depends(require_cualquier_rol),
):
    result = await db.execute(
        select(CitacionComunicacion).where(
            CitacionComunicacion.id_atencion == id_atencion_ref
        )
    )
    return result.scalars().all()
