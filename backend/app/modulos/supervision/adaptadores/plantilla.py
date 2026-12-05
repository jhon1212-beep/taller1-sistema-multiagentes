"""AR-02: explicaciones deterministas sin llamadas a un LLM."""

from typing import Any, Mapping, Sequence

from app.modulos.supervision.dominio import Alerta, Explicacion


DESCRIPCIONES = {
    "R1": "Tarea no completada con fecha límite anterior al corte.",
    "R2": "Tarea en curso sin ediciones durante más de 7 días.",
    "R3": "Repositorio sin commits en los 7 días previos al corte.",
    "R4": "Carpeta sin documentos modificados en los 14 días previos al corte.",
    "R5": "Commit con posible incoherencia entre su mensaje y los archivos que modifica.",
    "R6": "Tarea sin terminar que se pasó a una semana posterior desde el corte anterior.",
}

FUENTES_POR_REGLA = {
    "R1": "notion",
    "R2": "notion",
    "R3": "github",
    "R4": "drive",
    "R5": "github",
    "R6": "notion",
}

# R5 no acusa: el docente revisa el commit y decide.
NOTA_R5 = "Revise el commit antes de sacar conclusiones; la alerta no asigna nota ni juicio."


class GeneradorExplicacionPlantilla:
    """Explica una alerta que el motor ya ha detectado."""

    def generar(
        self,
        alerta: Alerta,
        fecha_corte: str,
        contexto: Sequence[Mapping[str, Any]] | None = None,
    ) -> Explicacion:
        regla = alerta["regla"]

        if regla not in DESCRIPCIONES:
            raise ValueError(f"Regla de alerta desconocida: {regla}")

        if alerta["fuente"] != FUENTES_POR_REGLA[regla]:
            raise ValueError("La fuente no corresponde a la regla.")

        referencias = ", ".join(alerta["evidencia_ids"])
        if not referencias:
            referencias = "sin referencias disponibles"

        motivo = f"{alerta['motivo']} {NOTA_R5} " if alerta.get("motivo") else ""
        texto = (
            f"Regla {regla}: {DESCRIPCIONES[regla]} {motivo}"
            f"Fuente: {alerta['fuente']}. "
            f"Fecha de corte: {fecha_corte}. "
            f"Referencias de evidencia: {referencias}."
        )

        return {
            "texto": texto,
            "origen": "plantilla",
        }

    def generar_lote(
        self,
        alertas: Sequence[Alerta],
        fecha_corte: str,
        contextos: Sequence[Sequence[Mapping[str, Any]]] | None = None,
    ) -> list[Explicacion]:
        """TA-046: misma interfaz por lote; la plantilla no consume cuota."""
        return [
            self.generar(alerta, fecha_corte, contexto=contextos[i] if contextos else None)
            for i, alerta in enumerate(alertas)
        ]
