"""Autenticación — login, token JWT, perfil actual."""
from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError

from app.database import get_db
from app.models import Usuario, Rol, RolNombre
from app.schemas import (
    TokenResponse,
    UsuarioPerfilOut,
    UsuarioPerfilUpdate,
    UsuarioRegistroAprendiz,
)
from app.security import hash_password, verify_password, crear_token, get_current_user
from app.services.auditoria_service import registrar_auditoria

router = APIRouter(prefix="/auth", tags=["Autenticación"])


@router.post("/token", response_model=TokenResponse, summary="Login — obtener JWT")
async def login(
    request: Request,
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Usuario).where(Usuario.correo_institucional == form_data.username)
    )
    usuario = result.scalar_one_or_none()

    if not usuario or not verify_password(form_data.password, usuario.password_hash):
        # Auditar intento fallido (PA-05)
        await registrar_auditoria(
            db=db,
            id_usuario=None,
            entidad="USUARIO",
            id_registro=form_data.username,
            accion="ACCESO_DENEGADO",
            ip=request.client.host if request.client else None,
        )
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Credenciales incorrectas.",
        )

    if not usuario.activo:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cuenta desactivada.",
        )

    # Obtener nombre del rol para incluirlo en el token
    rol_res = await db.execute(select(Rol).where(Rol.id_rol == usuario.id_rol))
    rol = rol_res.scalar_one()

    token = crear_token({"sub": str(usuario.id_usuario), "rol": rol.nombre})

    await registrar_auditoria(
        db=db,
        id_usuario=usuario.id_usuario,
        entidad="USUARIO",
        id_registro=str(usuario.id_usuario),
        accion="LOGIN",
        ip=request.client.host if request.client else None,
    )
    await db.commit()

    return TokenResponse(
        access_token=token,
        id_usuario=usuario.id_usuario,
        rol=rol.nombre,
        nombres=usuario.nombres,
        apellidos=usuario.apellidos,
    )


@router.post(
    "/registro-aprendiz",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Crear cuenta de aprendiz",
)
async def registrar_aprendiz(
    body: UsuarioRegistroAprendiz,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    duplicado = await db.execute(
        select(Usuario).where(
            (Usuario.correo_institucional == body.correo_institucional)
            | (Usuario.numero_documento == body.numero_documento)
        )
    )
    if duplicado.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="El correo o documento ya está registrado.",
        )

    rol_result = await db.execute(
        select(Rol).where(Rol.nombre == RolNombre.APRENDIZ.value)
    )
    rol = rol_result.scalar_one_or_none()
    if not rol:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="El rol de aprendiz no está configurado.",
        )

    usuario = Usuario(
        id_rol=rol.id_rol,
        tipo_documento=body.tipo_documento.value,
        numero_documento=body.numero_documento,
        nombres=body.nombres,
        apellidos=body.apellidos,
        correo_institucional=body.correo_institucional,
        telefono=body.telefono,
        edad=body.edad,
        medio_comunicacion_preferido=body.medio_comunicacion_preferido.value,
        programa_formacion=body.programa_formacion,
        ficha=body.ficha,
        sede=body.sede,
        contacto_emergencia_nombre=body.contacto_emergencia_nombre,
        contacto_emergencia_parentesco=body.contacto_emergencia_parentesco,
        contacto_emergencia_telefono=body.contacto_emergencia_telefono,
        password_hash=hash_password(body.password),
    )
    db.add(usuario)
    try:
        await db.flush()
        await registrar_auditoria(
            db=db,
            id_usuario=usuario.id_usuario,
            entidad="USUARIO",
            id_registro=str(usuario.id_usuario),
            accion="INSERT",
            datos_nuevos={
                "nombres": body.nombres,
                "apellidos": body.apellidos,
                "correo": body.correo_institucional,
                "rol": RolNombre.APRENDIZ.value,
            },
            ip=request.client.host if request.client else None,
        )
        await db.commit()
        await db.refresh(usuario)
    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="El correo o documento ya está registrado.",
        ) from exc

    token = crear_token({"sub": str(usuario.id_usuario), "rol": rol.nombre})
    return TokenResponse(
        access_token=token,
        id_usuario=usuario.id_usuario,
        rol=rol.nombre,
        nombres=usuario.nombres,
        apellidos=usuario.apellidos,
    )


@router.get(
    "/me",
    response_model=UsuarioPerfilOut,
    summary="Perfil del usuario autenticado",
)
async def perfil_actual(current_user: Usuario = Depends(get_current_user)):
    return current_user


@router.patch(
    "/me",
    response_model=UsuarioPerfilOut,
    summary="Actualizar los datos personales del usuario autenticado",
)
async def actualizar_perfil(
    body: UsuarioPerfilUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    cambios = body.model_dump(exclude_unset=True)
    if not cambios:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No hay datos para actualizar.",
        )

    condiciones = []
    if "correo_institucional" in cambios:
        condiciones.append(Usuario.correo_institucional == cambios["correo_institucional"])
    if "numero_documento" in cambios:
        condiciones.append(Usuario.numero_documento == cambios["numero_documento"])
    if condiciones:
        duplicado = await db.execute(
            select(Usuario.id_usuario).where(
                Usuario.id_usuario != current_user.id_usuario,
                or_(*condiciones),
            ).limit(1)
        )
        if duplicado.scalar_one_or_none() is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="El correo o documento ya está registrado.",
            )

    if "tipo_documento" in cambios and cambios["tipo_documento"] is not None:
        cambios["tipo_documento"] = cambios["tipo_documento"].value
    if (
        "medio_comunicacion_preferido" in cambios
        and cambios["medio_comunicacion_preferido"] is not None
    ):
        cambios["medio_comunicacion_preferido"] = cambios[
            "medio_comunicacion_preferido"
        ].value

    for campo, valor in cambios.items():
        setattr(current_user, campo, valor)

    try:
        await db.flush()
        await registrar_auditoria(
            db=db,
            id_usuario=current_user.id_usuario,
            entidad="USUARIO",
            id_registro=str(current_user.id_usuario),
            accion="UPDATE",
            datos_nuevos={"campos_actualizados": sorted(cambios)},
            ip=request.client.host if request.client else None,
        )
        await db.commit()
        await db.refresh(current_user)
    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="El correo o documento ya está registrado.",
        ) from exc

    return current_user
