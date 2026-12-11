import pytest

from app.schemas import validar_contrasena_segura


def test_accepts_password_with_required_characters():
    assert validar_contrasena_segura("Conecta1234#") == "Conecta1234#"


@pytest.mark.parametrize(
    "password",
    [
        "short#1",
        "conecta1234#",
        "Conecta1234",
        "A" * 70 + "é#",
    ],
)
def test_rejects_password_missing_policy_or_exceeding_bcrypt_limit(password):
    with pytest.raises(ValueError):
        validar_contrasena_segura(password)
