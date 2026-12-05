"""Vínculo de cada integrante con su persona de Notion y su usuario de Drive.

Junto con usuarios_github (0003), cada integrante queda unido 1 a 1 con su
identidad en cada fuente. Así la evidencia se agrupa por el vínculo que confirmó
el docente y no por parecido de nombres.

Revision ID: 0005
Revises: 0004
"""
from typing import Sequence, Union

from alembic import op

revision: str = '0005'
down_revision: Union[str, Sequence[str], None] = '0004'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # IF NOT EXISTS: el backend también las crea al iniciar (compartido/db.py).
    op.execute("ALTER TABLE integrante ADD COLUMN IF NOT EXISTS nombre_notion VARCHAR(120)")
    op.execute("ALTER TABLE integrante ADD COLUMN IF NOT EXISTS usuarios_drive VARCHAR(255)")


def downgrade() -> None:
    op.drop_column('integrante', 'usuarios_drive')
    op.drop_column('integrante', 'nombre_notion')
