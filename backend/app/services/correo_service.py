"""
Servicio real de envío de correo electrónico (aiosmtplib + SMTP).
Usado por:
  - Citaciones/comunicaciones (previa confirmación explícita del usuario — PBI009)
  - Recordatorios externos de seguimientos próximos o vencidos (PBI011)
"""
import logging
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import Optional

import aiosmtplib

from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


async def enviar_correo(
    destino: str,
    asunto: str,
    cuerpo_html: str,
    cuerpo_texto: Optional[str] = None,
) -> bool:
    """
    Envía un correo real via SMTP configurado.
    Retorna True si el envío fue exitoso, False en caso de error.
    NUNCA se llama automáticamente — siempre por acción explícita del usuario
    o por el scheduler de recordatorios.
    """
    if not settings.smtp_user:
        logger.warning("SMTP no configurado — correo NO enviado a %s", destino)
        return False

    msg = MIMEMultipart("alternative")
    msg["Subject"] = asunto
    msg["From"] = f"{settings.smtp_from_name} <{settings.smtp_from}>"
    msg["To"] = destino

    if cuerpo_texto:
        msg.attach(MIMEText(cuerpo_texto, "plain", "utf-8"))
    msg.attach(MIMEText(cuerpo_html, "html", "utf-8"))

    try:
        await aiosmtplib.send(
            msg,
            hostname=settings.smtp_host,
            port=settings.smtp_port,
            username=settings.smtp_user,
            password=settings.smtp_password,
            start_tls=True,
        )
        logger.info("Correo enviado a %s — asunto: %s", destino, asunto)
        return True
    except Exception as exc:
        logger.error("Error al enviar correo a %s: %s", destino, exc)
        return False


def construir_html_citacion(
    nombre_aprendiz: str,
    coordinacion: str,
    cuerpo: str,
) -> str:
    """HTML para citaciones institucionales (PBI009)."""
    return f"""
    <html>
    <body style="font-family:'Georgia',serif;line-height:1.7;color:#3d2b1f;background:#fdf6ed;">
    <div style="max-width:620px;margin:auto;padding:32px;
                border:1px solid #d4b896;border-radius:12px;background:#fff9f2;">
      <div style="background:#3d2b1f;padding:20px 24px;border-radius:8px 8px 0 0;">
        <h1 style="color:#f5e6d0;font-size:18px;margin:0;">
          Conecta — Dimensión Psicosocial
        </h1>
        <p style="color:#c4956a;margin:4px 0 0;font-size:13px;">SENA</p>
      </div>
      <div style="padding:24px;">
        <p>Apreciado/a <strong>{nombre_aprendiz}</strong>,</p>
        <p>{cuerpo}</p>
        <hr style="border:none;border-top:1px solid #e8d5b7;margin:24px 0;"/>
        <p style="font-size:12px;color:#8b6b4a;">
          Coordinación: {coordinacion}<br/>
          Este mensaje es de carácter institucional y confidencial.<br/>
          Por favor no responda a este correo electrónico.
        </p>
      </div>
    </div>
    </body>
    </html>
    """


def construir_html_recordatorio(
    nombre_profesional: str,
    nombre_aprendiz: str,
    fecha: str,
    tipo: str,
    vencido: bool,
) -> str:
    """HTML para recordatorios externos de seguimientos (PBI011)."""
    color_alerta = "#c0392b" if vencido else "#c4956a"
    etiqueta = "⚠ SEGUIMIENTO VENCIDO" if vencido else "🔔 Próximo seguimiento"
    return f"""
    <html>
    <body style="font-family:Arial,sans-serif;line-height:1.6;color:#3d2b1f;background:#fdf6ed;">
    <div style="max-width:600px;margin:auto;padding:28px;
                border:2px solid {color_alerta};border-radius:10px;background:#fff9f2;">
      <h2 style="color:{color_alerta};margin-top:0;">{etiqueta}</h2>
      <p>Hola <strong>{nombre_profesional}</strong>,</p>
      <p>Tiene un seguimiento programado para el/la aprendiz
         <strong>{nombre_aprendiz}</strong>
         el <strong>{fecha}</strong>.</p>
      <p>{'Este seguimiento está <strong>vencido</strong>. Por favor regístrelo o reprogramelo.' if vencido else 'Recuerde registrar la sesión en el sistema.'}</p>
      <p style="font-size:12px;color:#8b6b4a;">
        Sistema Conecta — Dimensión Psicosocial SENA
      </p>
    </div>
    </body>
    </html>
    """
