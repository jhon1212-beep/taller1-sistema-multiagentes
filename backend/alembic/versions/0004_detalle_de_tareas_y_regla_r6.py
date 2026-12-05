"""Detalle de las tareas de Notion (horas, puntos, plan, adjuntos y avance) y regla R6.

- evidencia.detalle (JSONB, opcional): datos de la tarea que no todas las bases
  tienen. Si la base no los tiene, queda NULL y nada cambia.
- alerta.regla admite R6: tarea sin terminar que se pasó a una semana posterior.

Revision ID: 0004
Revises: 0003
"""
from typing import Sequence, Union

from alembic import op

revision: str = '0004'
down_revision: Union[str, Sequence[str], None] = '0003'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

NOMBRE = 'ck_alerta_regla_valida'


def upgrade() -> None:
    # IF NOT EXISTS: el backend también lo asegura al iniciar (compartido/db.py).
    op.execute("ALTER TABLE evidencia ADD COLUMN IF NOT EXISTS detalle JSONB")
    op.execute(f"ALTER TABLE alerta DROP CONSTRAINT IF EXISTS {NOMBRE}")
    op.create_check_constraint(op.f(NOMBRE), 'alerta', "regla IN ('R1', 'R2', 'R3', 'R4', 'R5', 'R6')")


def downgrade() -> None:
    op.execute("DELETE FROM alerta WHERE regla = 'R6'")
    op.drop_constraint(op.f(NOMBRE), 'alerta', type_='check')
    op.create_check_constraint(op.f(NOMBRE), 'alerta', "regla IN ('R1', 'R2', 'R3', 'R4', 'R5')")
    op.drop_column('evidencia', 'detalle')
