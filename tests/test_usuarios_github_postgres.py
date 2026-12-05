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
            integrantes=[Integrante("Castro Mendez Jhon Kevin", None, " @jhonk16 , ,", " Castro ", "Jhon Kevin Castro,"),
                         Integrante("Reyes Guerrero Luis Benjamin")],
            fuentes={"github": "o/r", "notion": "n"},
        ))
        try:
            leido = repo.obtener(docente.id, creado.id)
            assert [i.usuarios_github for i in leido.integrantes] == ["jhonk16", None]
            assert [(i.nombre_notion, i.usuarios_drive) for i in leido.integrantes] == [
                ("Castro", "Jhon Kevin Castro"), (None, None)]
            assert servicio.integrantes_registrados(s, creado.id) == [
                {"nombre": "Castro Mendez Jhon Kevin", "usuarios_github": "jhonk16",
                 "nombre_notion": "Castro", "usuarios_drive": "Jhon Kevin Castro"},
                {"nombre": "Reyes Guerrero Luis Benjamin", "usuarios_github": None,
                 "nombre_notion": None, "usuarios_drive": None},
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


def test_r6_admitida_en_la_base_y_plan_original_se_conserva(motor):
    from datetime import datetime, timezone

    from app.modulos.supervision.adaptadores.sql import SqlSupervisionRepository

    _asegurar_columnas_nuevas(motor)
    with motor.connect() as c:
        definicion = c.execute(text("select pg_get_constraintdef(oid) from pg_constraint "
                                    "where conname = 'ck_alerta_regla_valida'")).scalar()
    assert "R6" in definicion

    with Session(motor) as s:
        docente = orm.Docente(nombre="Docente plan", correo="plan@prueba.test", password_hash="x")
        s.add(docente)
        s.flush()
        proyecto = orm.Proyecto(docente_id=docente.id, nombre="Proyecto plan", curso="TI1",
                                fecha_inicio=date(2026, 9, 1), fecha_fin=date(2026, 12, 1),
                                url_publica="https://example.org", elemento_verificar="h1")
        s.add(proyecto)
        s.flush()
        fuente = orm.Fuente(proyecto_id=proyecto.id, tipo="notion", referencia="n")
        s.add(fuente)
        s.flush()
        repo = SqlSupervisionRepository(s)
        momento = datetime(2026, 10, 12, tzinfo=timezone.utc)
        try:
            for inicio in ("2026-10-05", "2026-10-12"):
                from app.modulos.evidencias.dominio import EvidenciaNotion
                ev = EvidenciaNotion(fuente="notion", id_externo="t1", autor="Ana", fecha="2026-10-12",
                                     descripcion="TA-001 x", proyecto_id=proyecto.id, estado="En curso",
                                     detalle={"plan": {"inicio": inicio, "fin": None}})
                repo._upsert_evidences([ev], {"notion": fuente.id}, momento)
            guardado = s.scalars(select_detalle(fuente.id)).one()
            assert guardado["plan"] == {"inicio": "2026-10-12", "fin": None}
            assert guardado["plan_original"] == {"inicio": "2026-10-05", "fin": None}
            assert repo.planes_guardados(proyecto.id) == {"t1": {"inicio": "2026-10-12", "fin": None}}
        finally:
            s.rollback()


def select_detalle(fuente_id):
    from sqlalchemy import select
    return select(orm.Evidencia.detalle).where(orm.Evidencia.fuente_id == fuente_id)
