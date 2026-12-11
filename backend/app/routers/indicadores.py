"""
Módulo Indicadores de Gestión y Exportación .xlsx
Cubre: HU-04, PBI012, PA-04
Solo COORDINADOR y ADMINISTRADOR ven indicadores agregados (RF-07).
"""
from datetime import datetime
from io import BytesIO
from fastapi import APIRouter, Depends, Query, Response, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.models import Atencion, ProgramacionSeguimiento, Usuario, EstadoCaso, EstadoProgramacion
from app.schemas import MetricasResponse
from app.security import get_current_user, require_admin_o_coord
from app.services.auditoria_service import registrar_auditoria

router = APIRouter(prefix="/indicadores", tags=["Indicadores y Exportación"])


def _aplicar_filtros(query, id_profesional, id_coordinacion, fecha_desde, fecha_hasta):
    if id_profesional:
        query = query.where(Atencion.id_profesional_responsable == id_profesional)
    if id_coordinacion:
        query = query.where(Atencion.id_coordinacion == id_coordinacion)
    if fecha_desde:
        query = query.where(Atencion.fecha_atencion >= fecha_desde)
    if fecha_hasta:
        query = query.where(Atencion.fecha_atencion <= fecha_hasta)
    return query


@router.get("/", response_model=MetricasResponse, summary="Indicadores de gestión (HU-04, PBI012)")
async def obtener_indicadores(
    id_profesional: int | None = None,
    id_coordinacion: int | None = None,
    fecha_desde: datetime | None = None,
    fecha_hasta: datetime | None = None,
    db: AsyncSession = Depends(get_db),
    _: Usuario = Depends(require_admin_o_coord),
):
    ahora = datetime.now()
    query = _aplicar_filtros(
        select(Atencion), id_profesional, id_coordinacion, fecha_desde, fecha_hasta
    )
    result = await db.execute(query)
    atenciones = result.scalars().all()

    conteos = {s.value: 0 for s in EstadoCaso}
    for a in atenciones:
        conteos[a.estado_caso] = conteos.get(a.estado_caso, 0) + 1

    venc_res = await db.execute(
        select(func.count()).where(
            and_(
                ProgramacionSeguimiento.estado_programacion == EstadoProgramacion.PENDIENTE,
                ProgramacionSeguimiento.fecha_programada < ahora,
            )
        )
    )
    vencidos = venc_res.scalar() or 0

    return MetricasResponse(
        identificada=conteos.get("IDENTIFICADA", 0),
        contactada=conteos.get("CONTACTADA", 0),
        en_seguimiento=conteos.get("EN_SEGUIMIENTO", 0),
        pendiente_seguimiento=conteos.get("PENDIENTE_SEGUIMIENTO", 0),
        cerrada=conteos.get("CERRADA", 0),
        remitida=conteos.get("REMITIDA", 0),
        total=len(atenciones),
        vencidos=vencidos,
    )


@router.get("/exportar/xlsx", summary="Exportar listado filtrado a .xlsx (PBI012 criterio 4)")
async def exportar_xlsx(
    request: Request,
    id_profesional: int | None = None,
    id_coordinacion: int | None = None,
    fecha_desde: datetime | None = None,
    fecha_hasta: datetime | None = None,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(require_admin_o_coord),
):
    import openpyxl
    from openpyxl.styles import Font, PatternFill, Alignment

    query = _aplicar_filtros(
        select(Atencion).options(selectinload(Atencion.aprendiz)),
        id_profesional, id_coordinacion, fecha_desde, fecha_hasta,
    ).order_by(Atencion.fecha_atencion.desc())
    result = await db.execute(query)
    atenciones = result.scalars().all()

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Atenciones"

    cabeceras = [
        "Código Caso", "Fecha Atención", "Nombres Aprendiz", "Apellidos",
        "Documento", "Coordinación ID", "Ámbito", "Prioridad",
        "Motivo Consulta", "Estado", "Profesional ID",
    ]
    color_header = "3D2B1F"
    for col_idx, cab in enumerate(cabeceras, 1):
        cel = ws.cell(row=1, column=col_idx, value=cab)
        cel.font = Font(bold=True, color="F5E6D0")
        cel.fill = PatternFill("solid", fgColor=color_header)
        cel.alignment = Alignment(horizontal="center")

    for fila, a in enumerate(atenciones, 2):
        ap = a.aprendiz
        ws.cell(row=fila, column=1, value=a.codigo_caso)
        ws.cell(row=fila, column=2, value=a.fecha_atencion.strftime("%Y-%m-%d %H:%M"))
        ws.cell(row=fila, column=3, value=ap.nombres if ap else "")
        ws.cell(row=fila, column=4, value=ap.apellidos if ap else "")
        ws.cell(row=fila, column=5, value=f"{ap.tipo_documento} {ap.numero_documento}" if ap else "")
        ws.cell(row=fila, column=6, value=a.id_coordinacion)
        ws.cell(row=fila, column=7, value=a.ambito)
        ws.cell(row=fila, column=8, value=a.nivel_prioridad)
        ws.cell(row=fila, column=9, value=a.motivo_consulta[:100])
        ws.cell(row=fila, column=10, value=a.estado_caso)
        ws.cell(row=fila, column=11, value=a.id_profesional_responsable)

    for col in ws.columns:
        ancho = max(len(str(c.value or "")) for c in col)
        ws.column_dimensions[col[0].column_letter].width = min(ancho + 4, 50)

    buf = BytesIO()
    wb.save(buf)
    buf.seek(0)

    await registrar_auditoria(
        db=db,
        id_usuario=current_user.id_usuario,
        entidad="ATENCION",
        id_registro="exportacion",
        accion="EXPORTACION",
        ip=request.client.host if request.client else None,
    )
    await db.commit()

    return Response(
        content=buf.getvalue(),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=atenciones_conecta.xlsx"},
    )
