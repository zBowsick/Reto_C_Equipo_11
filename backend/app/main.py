"""Punto de entrada de la aplicación FastAPI — Conecta Psicosocial."""
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.routers import auth, aprendices, atenciones, seguimientos, citaciones, citas, indicadores, usuarios, auditoria
from app.services.scheduler import iniciar_scheduler

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)
settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    iniciar_scheduler()
    yield


app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="Sistema de Consolidado y Seguimiento de Atenciones Psicosociales — SENA RETO C",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def handler_global(request: Request, exc: Exception):
    logger.error("Error no controlado: %s", exc, exc_info=True)
    return JSONResponse(status_code=500, content={"detail": "Error interno del servidor."})


PREFIX = "/api/v1"
app.include_router(auth.router,        prefix=PREFIX)
app.include_router(aprendices.router,  prefix=PREFIX)
app.include_router(atenciones.router,  prefix=PREFIX)
app.include_router(seguimientos.router, prefix=PREFIX)
app.include_router(citaciones.router,  prefix=PREFIX)
app.include_router(citas.router,       prefix=PREFIX)
app.include_router(indicadores.router, prefix=PREFIX)
app.include_router(usuarios.router,    prefix=PREFIX)
app.include_router(auditoria.router,   prefix=PREFIX)


@app.get("/health", tags=["Sistema"])
async def health():
    return {"status": "ok", "app": settings.app_name, "version": "1.0.0"}
