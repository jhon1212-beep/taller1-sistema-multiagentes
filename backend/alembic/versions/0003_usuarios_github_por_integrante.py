"""Usuarios de GitHub de cada integrante (vínculo GitHub ↔ Notion).

Permite decir que «jhonk16» en GitHub es el mismo integrante que «Castro» en
Notion, para verificar que lo que el tablero da por hecho está en el repositorio
y subido por quien lo tenía asignado. Puede tener varios usuarios separados por
coma (por ejemplo, una cuenta de GitHub y el nombre que usa git en otra PC).

Revision ID: 0003
Revises: 0002
"""
from typing import Sequence, Union

from alembic import op

revision: str = '0003'
down_revision: Union[str, Sequence[str], None] = '0002'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # IF NOT EXISTS: el backend también la crea al iniciar (compartido/db.py) para no
    # caerse si se despliega antes de correr esta migración.
    op.execute("ALTER TABLE integrante ADD COLUMN IF NOT EXISTS usuarios_github VARCHAR(255)")


def downgrade() -> None:
    op.drop_column('integrante', 'usuarios_github')
