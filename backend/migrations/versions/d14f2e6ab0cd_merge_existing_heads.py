"""merge the location and calls migration branches

Revision ID: d14f2e6ab0cd
Revises: 2a4c9e7b31d0, 5b7a1c9d4e20
Create Date: 2026-12-17
"""

from typing import Sequence, Union

revision: str = "d14f2e6ab0cd"
down_revision: Union[str, Sequence[str], None] = ("2a4c9e7b31d0", "5b7a1c9d4e20")
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
