# -*- coding: utf-8 -*-
"""Pruebas de humo: comprobación rápida después de compilar, actualizar o desplegar.

Verifica que las funciones esenciales respondan antes de correr pruebas más largas:
backend vivo, documentación de la API, inicio de sesión, consulta de proyectos, de la
sesión y de un corte, y que el frontend cargue. No modifica datos.

Uso (local o contra producción):
    API_URL=https://taller1-backend-wn21.onrender.com \
    FRONT_URL=https://taller1-sistema-multiagentes.vercel.app \
    HUMO_CORREO=<docente> HUMO_CLAVE=<clave> \
    python scripts/pruebas_humo.py

Sin HUMO_CORREO/HUMO_CLAVE se omiten las comprobaciones que requieren sesión.
Termina con código 1 si alguna comprobación falla.
"""
from __future__ import annotations

import json
import os
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone

API = os.getenv("API_URL", "http://localhost:8000").rstrip("/")
FRONT = os.getenv("FRONT_URL", "").rstrip("/")
CORREO = os.getenv("HUMO_CORREO", "")
CLAVE = os.getenv("HUMO_CLAVE", "")
ESPERA_ARRANQUE_S = int(os.getenv("HUMO_ESPERA_S", "90"))  # Render Free puede estar dormido


def pedir(metodo: str, url: str, cuerpo: dict | None = None, token: str | None = None, timeout: int = 30):
    datos = json.dumps(cuerpo).encode() if cuerpo is not None else None
    peticion = urllib.request.Request(url, data=datos, method=metodo)
    peticion.add_header("Accept", "application/json, text/html")
    if datos is not None:
        peticion.add_header("Content-Type", "application/json")
    if token:
        peticion.add_header("Authorization", f"Bearer {token}")
    inicio = time.perf_counter()
    try:
        with urllib.request.urlopen(peticion, timeout=timeout) as resp:
            texto = resp.read().decode("utf-8", "replace")
            return resp.status, texto, (time.perf_counter() - inicio) * 1000
    except urllib.error.HTTPError as err:
        return err.code, err.read().decode("utf-8", "replace"), (time.perf_counter() - inicio) * 1000


resultados: list[dict] = []


def comprobar(nombre: str, funcion) -> object:
    try:
        ok, detalle, ms, valor = funcion()
    except Exception as err:  # una comprobación caída no detiene a las demás
        ok, detalle, ms, valor = False, f"{type(err).__name__}: {err}", 0.0, None
    resultados.append({"prueba": nombre, "estado": "PASS" if ok else "FAIL", "ms": round(ms), "detalle": detalle})
    print(f"[{'PASS' if ok else 'FAIL'}] {nombre} ({round(ms)} ms) {detalle}")
    return valor


def esperar_backend():
    limite = time.monotonic() + ESPERA_ARRANQUE_S
    while True:
        try:
            estado, texto, ms = pedir("GET", f"{API}/health", timeout=30)
            if estado == 200:
                return estado == 200 and json.loads(texto).get("status") == "ok", texto.strip(), ms, None
        except Exception:
            pass
        if time.monotonic() > limite:
            return False, f"sin respuesta en {ESPERA_ARRANQUE_S} s", 0.0, None
        time.sleep(5)


def main() -> int:
    print(f"Pruebas de humo · {datetime.now(timezone.utc).isoformat(timespec='seconds')} · API={API} FRONT={FRONT or '—'}")
    comprobar("H1 backend responde /health", esperar_backend)

    def docs():
        estado, texto, ms = pedir("GET", f"{API}/openapi.json")
        rutas = len(json.loads(texto).get("paths", {})) if estado == 200 else 0
        return estado == 200 and rutas > 0, f"HTTP {estado}, {rutas} rutas en el contrato", ms, None
    comprobar("H2 contrato OpenAPI publicado", docs)

    def login_invalido():
        estado, _, ms = pedir("POST", f"{API}/auth/login", {"correo": "no.existe@humo.test", "password": "x" * 10})
        return estado in (400, 401, 422), f"HTTP {estado} (se esperaba rechazo)", ms, None
    comprobar("H3 login rechaza credenciales inválidas", login_invalido)

    def sin_token():
        estado, _, ms = pedir("GET", f"{API}/proyectos")
        return estado == 401, f"HTTP {estado} (se esperaba 401)", ms, None
    comprobar("H4 rutas protegidas exigen sesión", sin_token)

    if CORREO and CLAVE:
        def login():
            estado, texto, ms = pedir("POST", f"{API}/auth/login", {"correo": CORREO, "password": CLAVE})
            token = json.loads(texto).get("token") if estado == 200 else None
            return bool(token), f"HTTP {estado}", ms, token
        token = comprobar("H5 inicio de sesión del docente", login)
        if token:
            def yo():
                estado, texto, ms = pedir("GET", f"{API}/auth/me", token=token)
                return estado == 200, f"HTTP {estado}", ms, None
            comprobar("H6 sesión vigente (/auth/me)", yo)

            def proyectos():
                estado, texto, ms = pedir("GET", f"{API}/proyectos", token=token)
                lista = json.loads(texto) if estado == 200 else []
                return estado == 200 and isinstance(lista, list), f"HTTP {estado}, {len(lista)} proyectos", ms, lista
            lista = comprobar("H7 lista de proyectos", proyectos) or []
            if lista:
                pid = lista[0]["id"]

                def historial():
                    estado, texto, ms = pedir("GET", f"{API}/proyectos/{pid}/historial", token=token)
                    return estado == 200, f"HTTP {estado} (proyecto {pid})", ms, None
                comprobar("H8 historial de cortes de un proyecto", historial)
    else:
        print("[OMITIDA] H5–H8: falta HUMO_CORREO / HUMO_CLAVE")

    if FRONT:
        def frontend():
            estado, texto, ms = pedir("GET", FRONT + "/")
            return estado == 200 and 'id="root"' in texto, f"HTTP {estado}", ms, None
        comprobar("H9 frontend carga la aplicación", frontend)

    fallos = [r for r in resultados if r["estado"] == "FAIL"]
    print(f"Resumen: {len(resultados) - len(fallos)} PASS, {len(fallos)} FAIL de {len(resultados)}")
    return 1 if fallos else 0


if __name__ == "__main__":
    sys.exit(main())
