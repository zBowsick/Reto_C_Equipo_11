"""
Módulo Usuarios — gestión de perfiles y roles.
Cubre: HU-05, PA-05
Regla clave: SOLO el ADMINISTRADOR puede crear, editar y desactivar usuarios.
"""
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_
from sqlalchemy.exc import IntegrityError

from app.database import get_db
from app.models import Usuario, Rol
from app.schemas import UsuarioCreate, UsuarioUpdate, UsuarioOut
from app.security import hash_password, require_admin, get_current_user
from app.services.auditoria_service import registrar_auditoria

router = APIRouter(prefix="/usuarios", tags=["Usuarios y Perfiles"])


@router.post("/", response_model=UsuarioOut, status_code=status.HTTP_201_CREATED)
async def crear_usuario(
    request: Request,
    body: UsuarioCreate,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(require_admin),
):
    dup = await db.execute(
        select(Usuario).where(
            or_(
                Usuario.correo_institucional == body.correo_institucional,
                Usuario.numero_documento == body.numero_documento,
            )
        )
    )
    if dup.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="El correo o documento ya está registrado.")

    usuario = Usuario(
        id_rol=body.id_rol,
        tipo_documento=body.tipo_documento,
        numero_documento=body.numero_documento,
        nombres=body.nombres,
        apellidos=body.apellidos,
        correo_institucional=body.correo_institucional,
        telefono=body.telefono,
        cargo_especialidad=body.cargo_especialidad,
        password_hash=hash_password(body.password),
    )
    db.add(usuario)
    await db.flush()
    await registrar_auditoria(
        db=db,
        id_usuario=current_user.id_usuario,
        entidad="USUARIO",
        id_registro=str(usuario.id_usuario),
        accion="INSERT",
        datos_nuevos={
            "nombres": body.nombres,
            "apellidos": body.apellidos,
            "correo": body.correo_institucional,
            "id_rol": body.id_rol,
        },
        ip=request.client.host if request.client else None,
    )
    await db.commit()
    await db.refresh(usuario)
    return usuario


@router.get("/", response_model=list[UsuarioOut])
async def listar_usuarios(
    pagina: int = Query(1, ge=1),
    tamano: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    _: Usuario = Depends(require_admin),
):
    result = await db.execute(
        select(Usuario).offset((pagina - 1) * tamano).limit(tamano)
    )
    return result.scalars().all()


@router.patch("/{id_usuario}", response_model=UsuarioOut)
async def actualizar_usuario(
    id_usuario: int,
    request: Request,
    body: UsuarioUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(require_admin),
):
    """Solo ADMINISTRADOR puede editar datos de cualquier usuario (HU-05)."""
    result = await db.execute(select(Usuario).where(Usuario.id_usuario == id_usuario))
    usuario = result.scalar_one_or_none()
    if not usuario:
        raise HTTPException(status_code=404, detail="Usuario no encontrado.")

    cambios = body.model_dump(exclude_unset=True)
    if not cambios:
        raise HTTPException(status_code=400, detail="No hay datos para actualizar.")

    if "id_rol" in cambios:
        rol = await db.execute(select(Rol.id_rol).where(Rol.id_rol == cambios["id_rol"]))
        if rol.scalar_one_or_none() is None:
            raise HTTPException(status_code=404, detail="Rol no encontrado.")

    condiciones = []
    if "correo_institucional" in cambios:
        condiciones.append(Usuario.correo_institucional == cambios["correo_institucional"])
    if "numero_documento" in cambios:
        condiciones.append(Usuario.numero_documento == cambios["numero_documento"])
    if condiciones:
        duplicado = await db.execute(
            select(Usuario.id_usuario).where(
                Usuario.id_usuario != id_usuario,
                or_(*condiciones),
            ).limit(1)
        )
        if duplicado.scalar_one_or_none() is not None:
            raise HTTPException(
                status_code=409,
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
        setattr(usuario, campo, valor)

    try:
        await db.flush()
        await registrar_auditoria(
            db=db,
            id_usuario=current_user.id_usuario,
            entidad="USUARIO",
            id_registro=str(id_usuario),
            accion="UPDATE",
            datos_nuevos={"campos_actualizados": sorted(cambios)},
            ip=request.client.host if request.client else None,
        )
        await db.commit()
        await db.refresh(usuario)
    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(
            status_code=409,
            detail="El correo o documento ya está registrado.",
        ) from exc
    return usuario


@router.get("/roles", response_model=list[dict])
async def listar_roles(
    db: AsyncSession = Depends(get_db),
    _: Usuario = Depends(require_admin),
):
    result = await db.execute(select(Rol))
    roles = result.scalars().all()
    return [{"id_rol": r.id_rol, "nombre": r.nombre, "descripcion": r.descripcion} for r in roles]
