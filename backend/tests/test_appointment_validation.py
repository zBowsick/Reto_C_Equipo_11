from datetime import datetime, timedelta, timezone

import pytest
from pydantic import ValidationError

from app.schemas import (
    DisponibilidadCreate,
    SolicitudCitaCreate,
    SolicitudCitaEstadoUpdate,
)


def test_accepts_future_timezone_aware_availability():
    start = datetime.now(timezone.utc) + timedelta(days=1)
    slot = DisponibilidadCreate(
        fecha_hora_inicio=start,
        fecha_hora_fin=start + timedelta(minutes=45),
    )

    assert slot.fecha_hora_fin > slot.fecha_hora_inicio


@pytest.mark.parametrize(
    ("start", "end"),
    [
        (
            datetime(2030, 1, 1, 10),
            datetime(2030, 1, 1, 11),
        ),
        (
            datetime(2030, 1, 1, 11, tzinfo=timezone.utc),
            datetime(2030, 1, 1, 10, tzinfo=timezone.utc),
        ),
    ],
)
def test_rejects_availability_without_timezone_or_valid_order(start, end):
    with pytest.raises(ValidationError):
        DisponibilidadCreate(
            fecha_hora_inicio=start,
            fecha_hora_fin=end,
        )


def test_appointment_request_requires_reason_and_contact_details():
    with pytest.raises(ValidationError):
        SolicitudCitaCreate(
            id_disponibilidad=1,
            motivo="Muy corto",
            telefono="123",
            programa_formacion="",
            ficha="",
        )

    solicitud = SolicitudCitaCreate(
        id_disponibilidad=1,
        motivo="Necesito orientación con mi proceso académico.",
        telefono="3001234567",
        programa_formacion="Análisis y desarrollo de software",
        ficha="1234567",
    )
    assert solicitud.telefono == "3001234567"


def test_specialist_can_only_confirm_or_reject_a_request():
    assert SolicitudCitaEstadoUpdate(estado="CONFIRMADA").estado == "CONFIRMADA"
    with pytest.raises(ValidationError):
        SolicitudCitaEstadoUpdate(estado="PENDIENTE")
