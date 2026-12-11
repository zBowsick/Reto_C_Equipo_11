from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    # Base de datos
    database_url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/conecta_db"

    # JWT
    secret_key: str = "CAMBIA-ESTO-EN-PRODUCCION"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 480

    # SMTP
    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = ""
    smtp_from_name: str = "Conecta Psicosocial SENA"

    # Aplicación
    app_name: str = "Conecta — Dimensión Psicosocial"
    environment: str = "development"
    allowed_origins: str = "http://localhost:5173,http://localhost:3000"

    @property
    def cors_origins(self) -> list[str]:
        return [o.strip() for o in self.allowed_origins.split(",")]


@lru_cache
def get_settings() -> Settings:
    return Settings()
