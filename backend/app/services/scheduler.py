"""
Scheduler de recordatorios externos (APScheduler).
Ejecuta diariamente a las 07:00 hora Colombia (America/Bogota).
Envía correos reales a los profesionales con seguimientos próximos o vencidos.
Cubre: PBI011 (recordatorios externos).
"""
import logging
from datetime import datetime, timedelta

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from sqlalchemy import select, and_

from app.database import AsyncSessionLocal
from app.models import (
    ProgramacionSeguimiento, Atencion, Aprendiz, Usuario, EstadoProgramacion
)
from app.services.correo_service import enviar_correo, construir_html_recordatorio

logger = logging.getLogger(__name__)
scheduler = AsyncIOScheduler(timezone="America/Bogota")


async def _enviar_recordatorios() -> None:
    ahora = datetime.now()
    umbral_proximo = ahora + timedelta(days=2)

    async with AsyncSessionLocal() as db:
        # Seguimientos PENDIENTES que están próximos (<=2 días) o ya vencidos
        result = await db.execute(
            select(ProgramacionSeguimiento).where(
                and_(
                    ProgramacionSeguimiento.estado_programacion == EstadoProgramacion.PENDIENTE,
                    ProgramacionSeguimiento.fecha_programada <= umbral_proximo,
                    ProgramacionSeguimiento.email_recordatorio_enviado == False,
                )
            )
        )
        programaciones = result.scalars().all()

        enviados = 0
        for prog in programaciones:
            vencido = prog.fecha_programada < ahora

            # Cargar datos relacionados
            at_res = await db.execute(
                select(Atencion).where(Atencion.id_atencion == prog.id_atencion)
            )
            atencion = at_res.scalar_one_or_none()
            if not atencion:
                continue

            ap_res = await db.execute(
                select(Aprendiz).where(Aprendiz.id_aprendiz == atencion.id_aprendiz)
            )
            aprendiz = ap_res.scalar_one_or_none()

            prof_res = await db.execute(
                select(Usuario).where(
                    Usuario.id_usuario == prog.id_profesional_asignado
                )
            )
            profesional = prof_res.scalar_one_or_none()

            if not profesional or not aprendiz:
                continue

            html = construir_html_recordatorio(
                nombre_profesional=f"{profesional.nombres} {profesional.apellidos}",
                nombre_aprendiz=f"{aprendiz.nombres} {aprendiz.apellidos}",
                fecha=prog.fecha_programada.strftime("%d/%m/%Y %H:%M"),
                tipo="vencido" if vencido else "próximo",
                vencido=vencido,
            )

            destino = profesional.correo_institucional
            asunto = (
                f"[Conecta] {'⚠ Seguimiento VENCIDO' if vencido else '🔔 Próximo seguimiento'} "
                f"— {aprendiz.nombres} {aprendiz.apellidos}"
            )

            exito = await enviar_correo(destino=destino, asunto=asunto, cuerpo_html=html)

            if exito:
                prog.email_recordatorio_enviado = True
                enviados += 1
                # Marcar como VENCIDA si ya pasó la fecha
                if vencido:
                    prog.estado_programacion = EstadoProgramacion.VENCIDA

        await db.commit()
        logger.info(
            "Recordatorios procesados: %d programaciones, %d correos enviados.",
            len(programaciones), enviados,
        )


def iniciar_scheduler() -> None:
    scheduler.add_job(
        _enviar_recordatorios,
        trigger="cron",
        hour=7,
        minute=0,
        id="recordatorios_diarios",
        replace_existing=True,
    )
    scheduler.start()
    logger.info("Scheduler iniciado — recordatorios diarios a las 07:00 (Bogotá).")
