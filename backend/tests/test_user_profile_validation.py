import pytest
from pydantic import ValidationError

from app.schemas import UsuarioPerfilUpdate, UsuarioRegistroAprendiz, UsuarioUpdate


REGISTRO_APRENDIZ = {
    "tipo_documento": "TI",
    "numero_documento": "12345678",
    "nombres": "Ana",
    "apellidos": "García",
    "correo_institucional": "ana@example.com",
    "telefono": "3001234567",
    "edad": 19,
    "medio_comunicacion_preferido": "WHATSAPP",
    "programa_formacion": "Análisis de software",
    "ficha": "1234567",
    "sede": "Centro",
    "contacto_emergencia_nombre": "Luis García",
    "contacto_emergencia_parentesco": "Padre",
    "contacto_emergencia_telefono": "3101234567",
    "password": "Conecta1234#",
}


def test_registration_accepts_all_profile_fields():
    aprendiz = UsuarioRegistroAprendiz(**REGISTRO_APRENDIZ)

    assert aprendiz.edad == 19
    assert aprendiz.medio_comunicacion_preferido == "WHATSAPP"
    assert aprendiz.contacto_emergencia_nombre == "Luis García"


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("edad", 13),
        ("medio_comunicacion_preferido", "SMS"),
        ("ficha", ""),
    ],
)
def test_registration_rejects_invalid_profile_fields(field, value):
    with pytest.raises(ValidationError):
        UsuarioRegistroAprendiz(**{**REGISTRO_APRENDIZ, field: value})


def test_self_profile_update_keeps_required_fields_non_null_but_phone_optional():
    with pytest.raises(ValidationError):
        UsuarioPerfilUpdate(edad=None)

    assert UsuarioPerfilUpdate(telefono=None).telefono is None


def test_admin_can_update_role_and_active_state_but_not_null_role():
    changes = UsuarioUpdate(id_rol=2, activo=False)
    assert changes.id_rol == 2
    assert changes.activo is False

    with pytest.raises(ValidationError):
        UsuarioUpdate(id_rol=None)
