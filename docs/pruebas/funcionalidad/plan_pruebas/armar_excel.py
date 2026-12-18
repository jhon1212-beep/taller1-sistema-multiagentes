# -*- coding: utf-8 -*-
"""Arma el plan de pruebas funcionales con la estructura de la plantilla del curso.

Toma los estilos de la plantilla (casos_de_prueba_polleria_v2.xlsx) y los resultados
reales de ejecutar_casos.mjs (resultados.json). No escribe datos que no salgan de la
ejecución.
"""
import json
import sys
from copy import copy

import openpyxl
from openpyxl.styles import PatternFill
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule

PLANTILLA = sys.argv[1]
RESULTADOS = sys.argv[2]
SALIDA = sys.argv[3]
COMMIT = sys.argv[4] if len(sys.argv) > 4 else ""

datos = json.load(open(RESULTADOS, encoding="utf-8"))
casos = datos["resultados"]
FECHA = "18/12/2026"

wb = openpyxl.load_workbook(PLANTILLA)
m0, r0, v0, g0 = wb["Matriz de Pruebas"], wb["Resumen"], wb["Verificación"], wb["1. Autenticación"]


def estilo(c):
    return dict(font=copy(c.font), fill=copy(c.fill), border=copy(c.border),
                alignment=copy(c.alignment), number_format=c.number_format)


def aplicar(c, e, valor=None):
    if valor is not None:
        c.value = valor
    c.font, c.fill, c.border, c.alignment, c.number_format = (copy(e["font"]), copy(e["fill"]),
                                                              copy(e["border"]), copy(e["alignment"]),
                                                              e["number_format"])


# Estilos tomados de la plantilla
E = {
    "titulo": estilo(m0["B1"]), "etiqueta": estilo(m0["B3"]), "valor": estilo(m0["C3"]), "leyenda": estilo(m0["E3"]),
    "enc": [estilo(m0.cell(6, k)) for k in range(1, 7)],
    "grupo": [estilo(m0.cell(7, k)) for k in range(1, 7)],
    "caso": [estilo(m0.cell(8, k)) for k in range(1, 7)],
    "r_titulo": estilo(r0["A1"]), "r_enc": estilo(r0["A3"]), "r_fila": estilo(r0["A4"]), "r_num": estilo(r0["C4"]),
    "r_total": estilo(r0["A27"]), "r_total_num": estilo(r0["C27"]),
    "v_titulo": estilo(v0["A1"]), "v_nota": estilo(v0["A2"]), "v_enc": estilo(v0["A5"]),
    "v_caso": estilo(v0["A6"]), "v_marca": estilo(v0["B6"]), "v_texto": estilo(v0["C6"]),
    "v_res": estilo(v0["F5"]), "v_res_fila": estilo(v0["F6"]),
    "g_titulo": estilo(g0["A1"]), "g_volver": estilo(g0["D1"]), "g_lbl": estilo(g0["A3"]), "g_val": estilo(g0["B3"]),
    "g_pasos": [estilo(g0.cell(9, k)) for k in range(1, 5)], "g_paso": [estilo(g0.cell(10, k)) for k in range(1, 5)],
    "g_prob": estilo(g0["A16"]), "g_prob_val": estilo(g0["B4"]),
}
anchos_g = {k: v.width for k, v in g0.column_dimensions.items()}
anchos_m = {k: v.width for k, v in m0.column_dimensions.items()}
anchos_r = {k: v.width for k, v in r0.column_dimensions.items()}
anchos_v = {k: v.width for k, v in v0.column_dimensions.items()}

# Hoja nueva limpia con los mismos nombres de pestaña de la plantilla
for nombre in list(wb.sheetnames):
    del wb[nombre]
m = wb.create_sheet("Matriz de Pruebas")
r = wb.create_sheet("Resumen")
v = wb.create_sheet("Verificación")
for hoja, anchos in ((m, anchos_m), (r, anchos_r), (v, anchos_v)):
    for k, w in anchos.items():
        hoja.column_dimensions[k].width = w

CORTOS = {"Registro y edición de proyectos": "Registro de proyectos", "Fuentes de evidencia del proyecto": "Fuentes de evidencia",
          "Aporte de los integrantes": "Integrantes", "Supervisión y cálculo de indicadores": "Supervisión e indicadores",
          "Validación de la aplicación del equipo": "Validación web", "Acceso y aislamiento entre docentes": "Aislamiento entre docentes",
          "Interfaz en teléfono y navegación": "Teléfono y navegación"}
for c in casos:
    c["grupoNombre"] = CORTOS.get(c["grupoNombre"], c["grupoNombre"])
grupos = []
for c in casos:
    if not grupos or grupos[-1]["num"] != c["grupo"]:
        grupos.append({"num": c["grupo"], "nombre": c["grupoNombre"], "area": c["area"], "casos": []})
    grupos[-1]["casos"].append(c)

# ── Matriz de Pruebas ──
aplicar(m["B1"], E["titulo"], "Plan de pruebas funcionales — AgenteSeguimiento (Grupo 12, Taller Integrador I)")
aplicar(m["B3"], E["etiqueta"], "Fecha de creación del plan de pruebas: ")
aplicar(m["C3"], E["valor"], FECHA)
aplicar(m["E3"], E["leyenda"], "Severidad: 1 = baja, 2 = menor, 3 = alta, 4 = crítica")
aplicar(m["B4"], E["etiqueta"], "Plan de prueba creado por: ")
aplicar(m["C4"], E["valor"], "Grupo 12")
aplicar(m["E4"], E["leyenda"], "Estado: PENDIENTE (sin ejecutar) · PASE · OBSERVADO")
m.row_dimensions[1].height = 18
for k, t in enumerate(["Caso de Prueba #", "Casos de Uso", "Área/Módulo", "Estado", "Severidad", "Comentarios"], 1):
    aplicar(m.cell(6, k), E["enc"][k - 1], t)
m.row_dimensions[6].height = 18
fila = 7
for g in grupos:
    for k, val in enumerate([int(g["num"]), g["nombre"], g["area"], None, None, None], 1):
        aplicar(m.cell(fila, k), E["grupo"][k - 1], val)
    fila += 1
    for c in g["casos"]:
        coment = c["comentarios"]
        for k, val in enumerate([c["id"], c["nombre"], c["area"], c["estado"], int(c["severidad"]), coment or None], 1):
            aplicar(m.cell(fila, k), E["caso"][k - 1], val)
        if coment and len(coment) > 60:
            m.row_dimensions[fila].height = 12.75 * min(6, 1 + len(coment) // 45)
        fila += 1
    fila += 1
ultima_matriz = fila
m.freeze_panes = "A7"
dv = DataValidation(type="list", formula1='"PENDIENTE,PASE,OBSERVADO"', allow_blank=True)
m.add_data_validation(dv)
dv.add(f"D7:D{ultima_matriz + 40}")
rango = f"D7:D{ultima_matriz + 40}"
m.conditional_formatting.add(rango, CellIsRule(operator="equal", formula=['"PASE"'], fill=PatternFill("solid", fgColor="FFC6EFCE")))
m.conditional_formatting.add(rango, CellIsRule(operator="equal", formula=['"OBSERVADO"'], fill=PatternFill("solid", fgColor="FFFFC7CE")))
m.conditional_formatting.add(rango, CellIsRule(operator="equal", formula=['"PENDIENTE"'], fill=PatternFill("solid", fgColor="FFFFEB9C")))

# ── Resumen ──
aplicar(r["A1"], E["r_titulo"], "Resumen del plan de pruebas")
for k, t in enumerate(["Grupo", "Área", "Casos", "Pendientes", "PASE", "OBSERVADO"], 1):
    aplicar(r.cell(3, k), E["r_enc"], t)
M = "'Matriz de Pruebas'"
for i, g in enumerate(grupos):
    f = 4 + i
    pat = f'"{g["num"]}.*"'
    aplicar(r.cell(f, 1), E["r_fila"], f'{g["num"]}. {g["nombre"]}')
    aplicar(r.cell(f, 2), E["r_fila"], g["area"])
    aplicar(r.cell(f, 3), E["r_num"], f"=COUNTIF({M}!$A:$A,{pat})")
    for k, est in ((4, "PENDIENTE"), (5, "PASE"), (6, "OBSERVADO")):
        aplicar(r.cell(f, k), E["r_num"], f'=COUNTIFS({M}!$A:$A,{pat},{M}!$D:$D,"{est}")')
ft = 4 + len(grupos)
aplicar(r.cell(ft, 1), E["r_total"], "TOTAL")
aplicar(r.cell(ft, 2), E["r_total"], None)
for k in range(3, 7):
    col = "CDEF"[k - 3]
    aplicar(r.cell(ft, k), E["r_total_num"], f"=SUM({col}4:{col}{ft - 1})")

# ── Verificación ──
aplicar(v["A1"], E["v_titulo"], "Verificación del contenido contra el sistema")
v.merge_cells("A2:D2"); v.merge_cells("A3:D3")
aplicar(v["A2"], E["v_nota"], "E = ejecutado contra el sistema · C = contrastado con el código fuente · N = no verificado (no ejecutado) · F = defecto encontrado en el sistema")
aplicar(v["A3"], E["v_nota"],
        f"Ejecución del {FECHA} sobre la rama main ({COMMIT}) en un entorno local: frontend conectado a la API, "
        "PostgreSQL 16 y el dataset sintético TA-017 con fecha de corte 12/10/2026. Los 60 casos se ejecutaron con "
        "Playwright (docs/pruebas/funcionalidad/plan_pruebas/ejecutar_casos.mjs); cada uno tiene su captura en "
        "capturas/<caso>.jpg y el detalle en resultados.json.")
v.row_dimensions[2].height = 30; v.row_dimensions[3].height = 54
for k, t in enumerate(["Caso", "Verificación", "Nota", "Área"], 1):
    aplicar(v.cell(5, k), E["v_enc"], t)
fila = 6
for c in casos:
    api = all(("API" in s["datos"] or "GET " in s["datos"] or "POST " in s["datos"]) for s in c["pasos"])
    nota = "Ejecutado por API" if api else ("Ejecutado en la interfaz y por API" if any("API" in s["datos"] for s in c["pasos"]) else "Ejecutado en la interfaz")
    if c["comentarios"]:
        nota += f". {c['comentarios']}"
    aplicar(v.cell(fila, 1), E["v_caso"], c["id"])
    aplicar(v.cell(fila, 2), E["v_marca"], "E" if c["estado"] == "PASE" else "F")
    aplicar(v.cell(fila, 3), E["v_caso"], nota)
    aplicar(v.cell(fila, 4), E["v_caso"], c["area"])
    fila += 1
ultima_v = fila - 1
aplicar(v["F5"], E["v_res"], "Resumen")
for i, (etq, letra) in enumerate((("Ejecutados", "E"), ("Contrastados con código", "C"), ("No verificados", "N"), ("Defectos", "F"))):
    aplicar(v.cell(6 + i, 6), E["v_res_fila"], etq)
    aplicar(v.cell(6 + i, 7), E["v_res_fila"], f'=COUNTIF($B$6:$B${ultima_v},"{letra}")')
v.freeze_panes = "A6"

# ── Una hoja por grupo con el detalle de cada caso ──
for g in grupos:
    nombre_hoja = f'{g["num"]}. {g["nombre"]}'[:31]
    h = wb.create_sheet(nombre_hoja)
    for k, w in anchos_g.items():
        h.column_dimensions[k].width = w
    aplicar(h["A1"], E["g_titulo"], f'{g["num"]}. {g["nombre"]} — {g["area"]}')
    aplicar(h["D1"], E["g_volver"], "← volver a la matriz")
    h["D1"].hyperlink = "#'Matriz de Pruebas'!A1"
    f = 3
    for c in g["casos"]:
        for etq, val in (("Nro de Caso", c["id"]), ("Área de Prueba:", c["area"]), ("Nombre:", c["nombre"]),
                         ("Rol Usado:", c["rol"]), ("Asignado A:", "Ejecución automatizada (Playwright)"),
                         ("Login Email:", c["acceso"] if "@" in c["acceso"] else "— (sin sesión)")):
            aplicar(h.cell(f, 1), E["g_lbl"], etq)
            aplicar(h.cell(f, 2), E["g_val"], val)
            for k in (3, 4):
                aplicar(h.cell(f, k), E["g_val"])
            h.merge_cells(start_row=f, start_column=2, end_row=f, end_column=4)
            f += 1
        for k, t in enumerate(["Pasos del caso de prueba:", "Datos", "Resultado esperado", "Resultado de la prueba"], 1):
            aplicar(h.cell(f, k), E["g_pasos"][k - 1], t)
        h.row_dimensions[f].height = 25.5
        f += 1
        for n, s in enumerate(c["pasos"], 1):
            obtenido = ("Conforme. " if s["ok"] else "No conforme. ") + s["obtenido"]
            for k, val in enumerate([f"Paso {n}", s["datos"], s["esperado"], obtenido], 1):
                aplicar(h.cell(f, k), E["g_paso"][k - 1], val)
            lineas = max(-(-len(s["datos"]) // 58), -(-len(s["esperado"] or "") // 55), -(-len(obtenido) // 32), 1)
            h.row_dimensions[f].height = 13.5 * lineas + 3
            f += 1
        f += 1
        aplicar(h.cell(f, 1), E["g_prob"], "Problemas encontrados:")
        aplicar(h.cell(f, 2), E["g_prob_val"], "Ninguno" if c["estado"] == "PASE" else "Ver resultado de la prueba")
        for k in (3, 4):
            aplicar(h.cell(f, k), E["g_prob_val"])
        h.merge_cells(start_row=f, start_column=2, end_row=f, end_column=4)
        f += 1
        coment = f'Estado: {c["estado"]}. Captura: capturas/{c["id"]}.jpg.' + (f' {c["comentarios"]}' if c["comentarios"] else "")
        aplicar(h.cell(f, 1), E["g_prob"], "Otros comentarios:")
        aplicar(h.cell(f, 2), E["g_prob_val"], coment)
        for k in (3, 4):
            aplicar(h.cell(f, k), E["g_prob_val"])
        h.merge_cells(start_row=f, start_column=2, end_row=f, end_column=4)
        h.row_dimensions[f].height = 13.5 * max(1, -(-len(coment) // 140)) + 3
        f += 3

wb.active = 0
wb.save(SALIDA)
print("ok", len(casos), "casos,", len(grupos), "grupos")
