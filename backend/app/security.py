"""Autenticación JWT y autorización RBAC."""
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.config import get_settings
from app.database import get_db
from app.models import Usuario, RolNombre

settings = get_settings()
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/token")


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


def crear_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    payload = data.copy()
    expire = datetime.now(timezone.utc) + (
        expires_delta or timedelta(minutes=settings.access_token_expire_minutes)
    )
    payload["exp"] = expire
    return jwt.encode(payload, settings.secret_key, algorithm=settings.algorithm)


async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db),
) -> Usuario:
    exc_401 = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Token inválido o expirado.",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
        user_id: Optional[str] = payload.get("sub")
        if user_id is None:
            raise exc_401
    except JWTError:
        raise exc_401

    result = await db.execute(select(Usuario).where(Usuario.id_usuario == int(user_id)))
    user = result.scalar_one_or_none()
    if not user or not user.activo:
        raise exc_401
    return user


def require_roles(*roles: str):
    """Dependencia de autorización RBAC. PA-05: deniega inmediatamente si el rol no coincide."""
    async def _check(
        request: Request,
        current_user: Usuario = Depends(get_current_user),
        db: AsyncSession = Depends(get_db),
    ) -> Usuario:
        # Obtener nombre del rol
        result = await db.execute(
            select(Usuario).where(Usuario.id_usuario == current_user.id_usuario)
        )
        u = result.scalar_one()
        rol_result = await db.execute(
            __import__("sqlalchemy", fromlist=["select"]).select(
                __import__("app.models", fromlist=["Rol"]).Rol
            ).where(
                __import__("app.models", fromlist=["Rol"]).Rol.id_rol == u.id_rol
            )
        )
        rol = rol_result.scalar_one()

        if rol.nombre not in roles:
            # Registrar ACCESO_DENEGADO en auditoría
            from app.services.auditoria_service import registrar_auditoria
            await registrar_auditoria(
                db=db,
                id_usuario=current_user.id_usuario,
                entidad="ACCESO",
                id_registro=str(request.url.path),
                accion="ACCESO_DENEGADO",
                ip=request.client.host if request.client else None,
            )
            await db.commit()
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Acceso denegado. No tiene permisos para esta operación.",
            )
        return current_user
    return _check


require_admin = require_roles(RolNombre.ADMINISTRADOR)
require_admin_o_coord = require_roles(RolNombre.ADMINISTRADOR, RolNombre.COORDINADOR)
require_cualquier_rol = require_roles(
    RolNombre.ADMINISTRADOR,
    RolNombre.COORDINADOR,
    RolNombre.PROFESIONAL_PSICOSOCIAL,
)
