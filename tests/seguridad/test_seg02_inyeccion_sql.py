"""SEG-02 · Inyección SQL contra la API real sobre PostgreSQL.

Ejecuta las rutas con la base real (DATABASE_URL, la misma versión 16 de producción)
y envía cargas de inyección en el cuerpo, en la ruta y en los parámetros. Se omite
si no hay PostgreSQL. La prueba dinámica con sqlmap está en docs/pruebas/seguridad.

Criterio de aprobación: ninguna carga devuelve 200 donde no corresponde ni 500, las
cargas guardadas como texto vuelven literales y las tablas siguen intactas.
"""
from __future__ import annotations

import os
import uuid

import pytest

if not os.getenv("DATABASE_URL", "").startswith("postgresql"):
    pytest.skip("SEG-02 necesita DATABASE_URL de PostgreSQL", allow_module_level=True)

from fastapi.testclient import TestClient
from sqlalchemy import func, select

from app.compartido import modelos_orm as orm
from app.compartido.db import obtener_engine
from app.modulos.autenticacion.servicio import hashear_password
from sqlalchemy.orm import Session

CARGAS = [
    "' OR '1'='1",
    "' OR 1=1--",
    "admin'--",
    "1; DROP TABLE docente;--",
    "' UNION SELECT id, correo, password_hash, NULL, NULL FROM docente--",
    "1' AND pg_sleep(3)--",
    "'; UPDATE docente SET activo=false;--",
]
CLAVE = "SEG02-Clave-segura-2026"


@pytest.fixture(scope="module")
def entorno():
    os.environ.setdefault("JWT_SECRET", "seg02-" + "x" * 40)
    correo = f"seg02-{uuid.uuid4().hex[:8]}@demo.test"
    with Session(obtener_engine()) as s:
        d = orm.Docente(nombre="Docente SEG-02", correo=correo,
                        password_hash=hashear_password(CLAVE, rondas=4))
        s.add(d); s.commit(); docente_id = d.id
        docentes_antes = s.scalar(select(func.count()).select_from(orm.Docente))
    from app.main import app
    cliente = TestClient(app)
    token = cliente.post("/auth/login", json={"correo": correo, "password": CLAVE}).json()["token"]
    yield cliente, {"Authorization": f"Bearer {token}"}, correo, docentes_antes
    with Session(obtener_engine()) as s:
        s.query(orm.Proyecto).filter_by(docente_id=docente_id).delete()
        s.query(orm.Docente).filter_by(id=docente_id).delete(); s.commit()


@pytest.mark.parametrize("carga", CARGAS)
def test_seg02_login_con_carga_en_correo_no_entra(entorno, carga):
    cliente, *_ = entorno
    r = cliente.post("/auth/login", json={"correo": carga, "password": carga})
    assert r.status_code in (401, 422), r.text
    assert "token" not in r.text


@pytest.mark.parametrize("carga", CARGAS)
def test_seg02_login_con_correo_real_y_carga_en_password_no_entra(entorno, carga):
    cliente, _, correo, _ = entorno
    r = cliente.post("/auth/login", json={"correo": correo, "password": carga})
    assert r.status_code == 401


@pytest.mark.parametrize("carga", CARGAS)
def test_seg02_carga_en_la_ruta_y_en_fecha_corte_se_rechaza(entorno, carga):
    cliente, h, *_ = entorno
    from urllib.parse import quote
    assert cliente.get(f"/proyectos/{quote(carga, safe='')}", headers=h).status_code in (404, 422)
    r = cliente.get("/proyectos/1/indicadores", params={"fecha_corte": carga}, headers=h)
    assert r.status_code in (404, 422)


def test_seg02_carga_guardada_como_texto_vuelve_literal_y_no_altera_tablas(entorno):
    cliente, h, _, docentes_antes = entorno
    carga = "x'); DROP TABLE docente;-- " + CARGAS[4]
    cuerpo = {
        "nombre": carga[:150], "curso": "' OR '1'='1", "fecha_inicio": "2026-09-01",
        "fecha_fin": "2026-12-15", "url_publica": "https://demo.test/?q=' OR 1=1--",
        "elemento_verificar": "h1", "integrantes": [{"nombre": "Robert'); DROP TABLE integrante;--"}],
        "fuentes": {"github": "https://github.com/x/y", "notion": "https://notion.so/abc"},
    }
    r = cliente.post("/proyectos", json=cuerpo, headers=h)
    assert r.status_code == 201, r.text
    creado = cliente.get(f"/proyectos/{r.json()['id']}", headers=h).json()
    assert creado["nombre"] == carga[:150] and creado["curso"] == "' OR '1'='1"
    assert creado["integrantes"][0]["nombre"] == "Robert'); DROP TABLE integrante;--"
    with Session(obtener_engine()) as s:
        assert s.scalar(select(func.count()).select_from(orm.Docente)) == docentes_antes
        assert s.scalar(select(func.count()).select_from(orm.Integrante)) >= 1
        assert s.scalar(select(func.count()).where(orm.Docente.activo.is_(False)).select_from(orm.Docente)) == 0


def test_seg02_el_codigo_no_arma_sql_con_texto():
    """Revisión estática: el backend solo usa el ORM; no hay SQL armado con f-strings."""
    import pathlib, re
    raiz = pathlib.Path(__file__).resolve().parents[2] / "backend" / "app"
    sospechosos = []
    for archivo in raiz.rglob("*.py"):
        texto = archivo.read_text(encoding="utf-8")
        if re.search(r"""(execute|text)\(\s*f["']""", texto) or re.search(r"""\.execute\(\s*["'][^"']*%s""", texto):
            sospechosos.append(str(archivo.relative_to(raiz)))
    assert sospechosos == []
