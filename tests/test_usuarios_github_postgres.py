"""Vínculo GitHub ↔ Notion: el usuario de GitHub de cada integrante se guarda en
PostgreSQL y llega a la pestaña Integrantes.

Necesita DATABASE_URL con las migraciones aplicadas (alembic upgrade head). Si no
hay base alcanzable, la prueba se omite.
"""
import os
from datetime import date

import pytest

sqlalchemy = pytest.importorskip("sqlalchemy")
from sqlalchemy import create_engine, text  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402

from app.compartido import modelos_orm as orm  # noqa: E402
from app.compartido.db import _asegurar_columnas_nuevas  # noqa: E402
from app.modulos.evidencias import servicio  # noqa: E402
from app.modulos.proyectos.adaptadores.sql import RepositorioProyectosSQL  # noqa: E402
from app.modulos.proyectos.dominio import Integrante, Proyecto  # noqa: E402

URL = os.getenv("DATABASE_URL", "")


@pytest.fixture
def motor():
    if not URL:
        pytest.skip("Falta DATABASE_URL.")
    motor = create_engine(URL)
    try:
        with motor.connect() as c:
            c.execute(text("select usuarios_github from integrante limit 1"))
    except Exception as error:  # base caída o sin migrar
        pytest.skip(f"PostgreSQL no disponible o sin migrar: {type(error).__name__}")
    return motor


def test_usuarios_de_github_se_guardan_y_se_leen(motor):
    with Session(motor) as s:
        docente = orm.Docente(nombre="Docente vínculo", correo="vinculo@prueba.test", password_hash="x")
        s.add(docente)
        s.flush()
        repo = RepositorioProyectosSQL(s)
        creado = repo.crear(Proyecto(
            docente_id=docente.id, nombre="Proyecto vínculo", curso="TI1",
            fecha_inicio=date(2026, 9, 1), fecha_fin=date(2026, 12, 1),
            url_publica="https://example.org", elemento_verificar="h1",
            integrantes=[Integrante("Castro Mendez Jhon Kevin", None, " @jhonk16 , ,"),
                         Integrante("Reyes Guerrero Luis Benjamin")],
            fuentes={"github": "o/r", "notion": "n"},
        ))
        try:
            leido = repo.obtener(docente.id, creado.id)
            assert [i.usuarios_github for i in leido.integrantes] == ["jhonk16", None]
            assert servicio.integrantes_registrados(s, creado.id) == [
                {"nombre": "Castro Mendez Jhon Kevin", "usuarios_github": "jhonk16"},
                {"nombre": "Reyes Guerrero Luis Benjamin", "usuarios_github": None},
            ]
        finally:  # el repositorio confirma la transacción: se limpia lo creado
            s.rollback()
            s.execute(text("delete from proyecto where id = :i"), {"i": creado.id})
            s.execute(text("delete from docente where id = :i"), {"i": docente.id})
            s.commit()


def test_la_columna_nueva_se_asegura_sin_error_si_ya_existe(motor):
    _asegurar_columnas_nuevas(motor)  # idempotente: no falla ni cambia nada
    with motor.connect() as c:
        assert c.execute(text("select count(*) from information_schema.columns "
                              "where table_name = 'integrante' and column_name = 'usuarios_github'")).scalar() == 1
