"""add shift-scoped, short-retention location sharing

Revision ID: 2a4c9e7b31d0
Revises: 8d2d4a61c7be
Create Date: 2026-12-15
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "2a4c9e7b31d0"
down_revision: Union[str, Sequence[str], None] = "8d2d4a61c7be"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "location_shifts",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("tenant_id", sa.Integer(), nullable=False),
        sa.Column("team_id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("consented_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("ended_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["team_id"], ["teams.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["tenant_id"], ["organizations.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    for column in ("tenant_id", "team_id", "user_id", "ended_at"):
        op.create_index(f"ix_location_shifts_{column}", "location_shifts", [column], unique=False)
    op.create_index(
        "uq_location_shift_active_user",
        "location_shifts",
        ["tenant_id", "user_id"],
        unique=True,
        sqlite_where=sa.text("ended_at IS NULL"),
        postgresql_where=sa.text("ended_at IS NULL"),
    )

    op.create_table(
        "location_points",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("tenant_id", sa.Integer(), nullable=False),
        sa.Column("team_id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("shift_id", sa.Integer(), nullable=False),
        sa.Column("client_point_id", sa.String(length=36), nullable=False),
        sa.Column("latitude", sa.Float(), nullable=False),
        sa.Column("longitude", sa.Float(), nullable=False),
        sa.Column("accuracy_m", sa.Float(), nullable=False),
        sa.Column("captured_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("received_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("latitude >= -90 AND latitude <= 90", name="ck_location_latitude_range"),
        sa.CheckConstraint(
            "longitude >= -180 AND longitude <= 180", name="ck_location_longitude_range"
        ),
        sa.CheckConstraint(
            "accuracy_m > 0 AND accuracy_m <= 10000", name="ck_location_accuracy_range"
        ),
        sa.ForeignKeyConstraint(["shift_id"], ["location_shifts.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["team_id"], ["teams.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["tenant_id"], ["organizations.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "tenant_id", "user_id", "client_point_id", name="uq_location_point_idempotency"
        ),
    )
    for column in ("tenant_id", "team_id", "user_id", "shift_id", "expires_at"):
        op.create_index(f"ix_location_points_{column}", "location_points", [column], unique=False)
    op.create_index(
        "ix_location_points_team_expiry",
        "location_points",
        ["tenant_id", "team_id", "expires_at"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_location_points_team_expiry", table_name="location_points")
    for column in ("expires_at", "shift_id", "user_id", "team_id", "tenant_id"):
        op.drop_index(f"ix_location_points_{column}", table_name="location_points")
    op.drop_table("location_points")
    op.drop_index("uq_location_shift_active_user", table_name="location_shifts")
    for column in ("ended_at", "user_id", "team_id", "tenant_id"):
        op.drop_index(f"ix_location_shifts_{column}", table_name="location_shifts")
    op.drop_table("location_shifts")
