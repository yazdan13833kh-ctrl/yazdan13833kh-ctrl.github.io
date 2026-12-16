"""add authorized call sessions and participants

Revision ID: 5b7a1c9d4e20
Revises: 2a4c9e7b31d0
Create Date: 2026-12-15
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "5b7a1c9d4e20"
down_revision: Union[str, Sequence[str], None] = "2a4c9e7b31d0"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "call_sessions",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("tenant_id", sa.Integer(), nullable=False),
        sa.Column("team_id", sa.Integer(), nullable=False),
        sa.Column("room_name", sa.String(length=120), nullable=False),
        sa.Column("kind", sa.String(length=16), nullable=False),
        sa.Column("mode", sa.String(length=16), nullable=False),
        sa.Column("status", sa.String(length=16), nullable=False),
        sa.Column("created_by_user_id", sa.Integer(), nullable=False),
        sa.Column("floor_holder_user_id", sa.Integer(), nullable=True),
        sa.Column("floor_lease_until", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("ended_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint("kind IN ('direct', 'group')", name="ck_call_kind"),
        sa.CheckConstraint("mode IN ('duplex', 'ptt')", name="ck_call_mode"),
        sa.CheckConstraint("status IN ('ringing', 'active', 'ended')", name="ck_call_status"),
        sa.ForeignKeyConstraint(["created_by_user_id"], ["users.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["floor_holder_user_id"], ["users.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["team_id"], ["teams.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["tenant_id"], ["organizations.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("room_name", name="uq_call_room_name"),
    )
    for column in ("tenant_id", "team_id", "status", "created_by_user_id"):
        op.create_index(f"ix_call_sessions_{column}", "call_sessions", [column], unique=False)

    op.create_table(
        "call_participants",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("tenant_id", sa.Integer(), nullable=False),
        sa.Column("call_session_id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("state", sa.String(length=16), nullable=False),
        sa.Column("invited_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("joined_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("left_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint(
            "state IN ('invited', 'joined', 'left')", name="ck_call_participant_state"
        ),
        sa.ForeignKeyConstraint(["call_session_id"], ["call_sessions.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["tenant_id"], ["organizations.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("call_session_id", "user_id", name="uq_call_participant_user"),
    )
    for column in ("tenant_id", "call_session_id", "user_id"):
        op.create_index(
            f"ix_call_participants_{column}", "call_participants", [column], unique=False
        )


def downgrade() -> None:
    for column in ("user_id", "call_session_id", "tenant_id"):
        op.drop_index(f"ix_call_participants_{column}", table_name="call_participants")
    op.drop_table("call_participants")
    for column in ("created_by_user_id", "status", "team_id", "tenant_id"):
        op.drop_index(f"ix_call_sessions_{column}", table_name="call_sessions")
    op.drop_table("call_sessions")
