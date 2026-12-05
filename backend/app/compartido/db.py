"""Conexión a PostgreSQL con SQLAlchemy. El motor se crea al usarlo, no al importar."""
from functools import lru_cache

import logging

from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

from app.compartido.config import obtener_database_url


_log = logging.getLogger(__name__)

# Columnas agregadas después del despliegue inicial. Las migraciones se corren a
# mano desde una PC (docs/tecnica.md); si alguien despliega sin correrlas, el
# backend las crea al iniciar para no caerse. Es idempotente y no toca datos.
_COLUMNAS_NUEVAS = (
    "ALTER TABLE integrante ADD COLUMN IF NOT EXISTS usuarios_github VARCHAR(255)",  # 0003
)


def _asegurar_columnas_nuevas(engine) -> None:
    if engine.dialect.name != "postgresql":
        return
    try:
        with engine.begin() as conexion:
            if conexion.execute(text("SELECT to_regclass('integrante')")).scalar() is None:
                return  # base vacía: la crea alembic upgrade head
            for sentencia in _COLUMNAS_NUEVAS:
                conexion.execute(text(sentencia))
    except Exception as error:  # noqa: BLE001 - sin permisos o sin base: se sigue igual
        _log.warning("No se pudieron revisar las columnas nuevas: %s", error)


@lru_cache
def obtener_engine():
    engine = create_engine(obtener_database_url(), pool_pre_ping=True)
    _asegurar_columnas_nuevas(engine)
    return engine


def obtener_sesion():
    """Dependencia de FastAPI: entrega una sesión y la cierra al terminar."""
    sesion = sessionmaker(bind=obtener_engine(), autoflush=False)()
    try:
        yield sesion
    finally:
        sesion.close()
