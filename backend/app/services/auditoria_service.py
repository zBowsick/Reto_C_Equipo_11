"""Servicio de auditoría — bitácora inmutable con snapshots JSON."""
from typing import Optional, Any
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Auditoria


async def registrar_auditoria(
    db: AsyncSession,
    entidad: str,
    id_registro: str,
    accion: str,
    id_usuario: Optional[int] = None,
    datos_anteriores: Optional[dict] = None,
    datos_nuevos: Optional[dict] = None,
    ip: Optional[str] = None,
    user_agent: Optional[str] = None,
) -> None:
    """
    Inserta un registro inmutable en la tabla auditoria.
    Se hace flush sin commit — el caller commit en su propia transacción.
    Cubre: PA-05 (ACCESO_DENEGADO), HU-05 (trazabilidad), RF-03 (snapshots).
    """
    entrada = Auditoria(
        id_usuario=id_usuario,
        entidad_afectada=entidad,
        id_registro_afectado=id_registro,
        accion=accion,
        datos_anteriores=datos_anteriores,
        datos_nuevos=datos_nuevos,
        ip_origen=ip,
        user_agent=user_agent,
    )
    db.add(entrada)
    await db.flush()
