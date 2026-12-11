"""Módulo Auditoría — bitácora de accesos y cambios. Solo ADMINISTRADOR."""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.models import Auditoria, Usuario
from app.schemas import AuditoriaOut
from app.security import require_admin

router = APIRouter(prefix="/auditoria", tags=["Auditoría"])


@router.get("/", response_model=list[AuditoriaOut])
async def listar_auditoria(
    id_usuario: int | None = None,
    accion: str | None = None,
    entidad: str | None = None,
    pagina: int = Query(1, ge=1),
    tamano: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    _: Usuario = Depends(require_admin),
):
    query = select(Auditoria).order_by(Auditoria.fecha_evento.desc())
    if id_usuario:
        query = query.where(Auditoria.id_usuario == id_usuario)
    if accion:
        query = query.where(Auditoria.accion == accion)
    if entidad:
        query = query.where(Auditoria.entidad_afectada == entidad)
    query = query.offset((pagina - 1) * tamano).limit(tamano)
    result = await db.execute(query)
    return result.scalars().all()
