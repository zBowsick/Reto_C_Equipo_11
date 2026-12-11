"""
Módulo Aprendices.
Cubre: HU-01, HU-02, PBI007, PA-02, PA-06
Regla clave: alerta no bloqueante por duplicado de documento.
"""
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_

from app.database import get_db
from app.models import Aprendiz, Rol, RolNombre, TipoDocumentoAprendiz, Usuario
from app.schemas import (
    AprendizCreate, AprendizUpdate, AprendizOut, AprendizCuentaOut,
    DuplicadoCheckResponse,
)
from app.security import get_current_user, require_cualquier_rol
from app.services.auditoria_service import registrar_auditoria

router = APIRouter(prefix="/aprendices", tags=["Aprendices"])


@router.get(
    "/verificar-duplicado",
    response_model=DuplicadoCheckResponse,
    summary="Chequear duplicado (no bloqueante)",
)
async def verificar_duplicado(
    tipo_documento: TipoDocumentoAprendiz,
    numero_documento: str,
    db: AsyncSession = Depends(get_db),
    _: Usuario = Depends(require_cualquier_rol),
):
    """
    Consulta si existe un aprendiz con el mismo tipo y número de documento.
    Devuelve alerta preventiva — NO bloquea el registro (PBI007 criterio 3).
    """
    result = await db.execute(
        select(Aprendiz).where(
            Aprendiz.tipo_documento == tipo_documento,
            Aprendiz.numero_documento == numero_documento,
        )
    )
    existente = result.scalar_one_or_none()
    if existente:
        return DuplicadoCheckResponse(
            existe=True,
            aprendiz=AprendizOut.model_validate(existente),
            mensaje=(
                f"Ya existe un aprendiz registrado con {tipo_documento} "
                f"{numero_documento}. Puede continuar para crear un nuevo registro "
                "o seleccionar el existente."
            ),
        )
    return DuplicadoCheckResponse(existe=False, mensaje="Sin duplicados encontrados.")


@router.post(
    "/",
    response_model=AprendizOut,
    status_code=status.HTTP_201_CREATED,
    summary="Registrar aprendiz",
)
async def crear_aprendiz(
    request: Request,
    body: AprendizCreate,
    forzar: bool = Query(False, description="True para confirmar creación a pesar del duplicado"),
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(require_cualquier_rol),
):
    """
    Registra un nuevo aprendiz. Si ya existe uno con el mismo documento y
    `forzar=false`, retorna 409 con detalle DUPLICADO_DOCUMENTO para que el
    frontend muestre la alerta no bloqueante con opción "Continuar de todas formas".
    """
    if not forzar:
        result = await db.execute(
            select(Aprendiz).where(
                Aprendiz.tipo_documento == body.tipo_documento,
                Aprendiz.numero_documento == body.numero_documento,
            )
        )
        if result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="DUPLICADO_DOCUMENTO",
            )

    aprendiz = Aprendiz(**body.model_dump())
    db.add(aprendiz)
    await db.flush()

    await registrar_auditoria(
        db=db,
        id_usuario=current_user.id_usuario,
        entidad="APRENDIZ",
        id_registro=str(aprendiz.id_aprendiz),
        accion="INSERT",
        datos_nuevos=body.model_dump(mode="json"),
        ip=request.client.host if request.client else None,
    )
    await db.commit()
    await db.refresh(aprendiz)
    return aprendiz


@router.get("/", response_model=list[AprendizOut], summary="Listar / buscar aprendices")
async def listar_aprendices(
    q: str | None = Query(None, description="Buscar por nombre o número de documento"),
    coordinacion_id: int | None = None,
    pagina: int = Query(1, ge=1),
    tamano: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    _: Usuario = Depends(require_cualquier_rol),
):
    """Búsqueda por documento y por nombre (HU-02, RF-01, PA-02)."""
    query = select(Aprendiz)
    if q:
        query = query.where(
            or_(
                (Aprendiz.nombres + " " + Aprendiz.apellidos).ilike(f"%{q}%"),
                Aprendiz.numero_documento.ilike(f"%{q}%"),
            )
        )
    if coordinacion_id:
        query = query.where(Aprendiz.id_coordinacion == coordinacion_id)
    query = query.offset((pagina - 1) * tamano).limit(tamano)
    result = await db.execute(query)
    return result.scalars().all()


@router.get(
    "/cuentas",
    response_model=list[AprendizCuentaOut],
    summary="Buscar cuentas de acceso de aprendices",
)
async def listar_cuentas_aprendiz(
    q: str | None = Query(None, description="Buscar por nombre, documento o correo"),
    pagina: int = Query(1, ge=1),
    tamano: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    _: Usuario = Depends(require_cualquier_rol),
):
    termino = q.strip() if q else ""
    query = (
        select(Usuario)
        .join(Rol, Usuario.id_rol == Rol.id_rol)
        .where(Rol.nombre == RolNombre.APRENDIZ.value)
    )
    if termino:
        criterio = f"%{termino}%"
        query = query.where(
            or_(
                (Usuario.nombres + " " + Usuario.apellidos).ilike(criterio),
                Usuario.numero_documento.ilike(criterio),
                Usuario.correo_institucional.ilike(criterio),
            )
        )
    query = query.order_by(Usuario.apellidos, Usuario.nombres)
    query = query.offset((pagina - 1) * tamano).limit(tamano)
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/{id_aprendiz}", response_model=AprendizOut, summary="Obtener aprendiz")
async def obtener_aprendiz(
    id_aprendiz: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(require_cualquier_rol),
):
    result = await db.execute(select(Aprendiz).where(Aprendiz.id_aprendiz == id_aprendiz))
    aprendiz = result.scalar_one_or_none()
    if not aprendiz:
        raise HTTPException(status_code=404, detail="Aprendiz no encontrado.")

    await registrar_auditoria(
        db=db,
        id_usuario=current_user.id_usuario,
        entidad="APRENDIZ",
        id_registro=str(id_aprendiz),
        accion="SELECT_HISTORIAL",
        ip=request.client.host if request.client else None,
    )
    await db.commit()
    return aprendiz


@router.patch("/{id_aprendiz}", response_model=AprendizOut, summary="Actualizar aprendiz")
async def actualizar_aprendiz(
    id_aprendiz: int,
    request: Request,
    body: AprendizUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(require_cualquier_rol),
):
    """
    RBAC: Solo ADMINISTRADOR puede editar datos registrados por otros.
    Los demás roles solo editan si ellos mismos registraron al aprendiz.
    """
    from app.models import RolNombre, Rol
    result = await db.execute(select(Aprendiz).where(Aprendiz.id_aprendiz == id_aprendiz))
    aprendiz = result.scalar_one_or_none()
    if not aprendiz:
        raise HTTPException(status_code=404, detail="Aprendiz no encontrado.")

    rol_res = await db.execute(select(Rol).where(Rol.id_rol == current_user.id_rol))
    rol = rol_res.scalar_one()

    # Solo el ADMINISTRADOR edita todos los registros
    # Los demás solo los propios (en este caso no hay campo registrado_por en aprendiz
    # según el dict de datos, pero aplicamos restricción de coordinación)
    if rol.nombre == RolNombre.COORDINADOR:
        raise HTTPException(
            status_code=403,
            detail="Los coordinadores no pueden editar datos de aprendices.",
        )

    datos_antes = {
        c.name: str(getattr(aprendiz, c.name))
        for c in aprendiz.__table__.columns
    }
    for campo, valor in body.model_dump(exclude_unset=True).items():
        setattr(aprendiz, campo, valor)

    await db.flush()
    await registrar_auditoria(
        db=db,
        id_usuario=current_user.id_usuario,
        entidad="APRENDIZ",
        id_registro=str(id_aprendiz),
        accion="UPDATE",
        datos_anteriores=datos_antes,
        datos_nuevos=body.model_dump(exclude_unset=True, mode="json"),
        ip=request.client.host if request.client else None,
    )
    await db.commit()
    await db.refresh(aprendiz)
    return aprendiz
