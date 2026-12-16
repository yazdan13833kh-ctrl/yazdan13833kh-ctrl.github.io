"""add scoped chat conversations and voice notes

Revision ID: 8d2d4a61c7be
Revises: 65acbda8d1f2
Create Date: 2026-12-15
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "8d2d4a61c7be"
down_revision: Union[str, Sequence[str], None] = "65acbda8d1f2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "conversations",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("tenant_id", sa.Integer(), nullable=False),
        sa.Column("kind", sa.String(length=16), nullable=False),
        sa.Column("title", sa.String(length=160), nullable=True),
        sa.Column("created_by_user_id", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("status", sa.String(length=24), nullable=False),
        sa.CheckConstraint("kind IN ('direct', 'group')", name="ck_conversation_kind"),
        sa.ForeignKeyConstraint(["created_by_user_id"], ["users.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["tenant_id"], ["organizations.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_conversations_tenant_id", "conversations", ["tenant_id"], unique=False)

    op.create_table(
        "conversation_members",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("tenant_id", sa.Integer(), nullable=False),
        sa.Column("conversation_id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("joined_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["conversation_id"], ["conversations.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["tenant_id"], ["organizations.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("conversation_id", "user_id", name="uq_conversation_member"),
    )
    op.create_index(
        "ix_conversation_members_tenant_id", "conversation_members", ["tenant_id"], unique=False
    )
    op.create_index(
        "ix_conversation_members_conversation_id",
        "conversation_members",
        ["conversation_id"],
        unique=False,
    )
    op.create_index(
        "ix_conversation_members_user_id", "conversation_members", ["user_id"], unique=False
    )

    op.create_table(
        "messages",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("tenant_id", sa.Integer(), nullable=False),
        sa.Column("conversation_id", sa.Integer(), nullable=True),
        sa.Column("channel_id", sa.Integer(), nullable=True),
        sa.Column("sender_user_id", sa.Integer(), nullable=False),
        sa.Column("client_message_id", sa.String(length=36), nullable=False),
        sa.Column("kind", sa.String(length=16), nullable=False),
        sa.Column("body", sa.Text(), nullable=True),
        sa.Column("voice_storage_key", sa.String(length=80), nullable=True),
        sa.Column("voice_mime_type", sa.String(length=80), nullable=True),
        sa.Column("voice_size_bytes", sa.Integer(), nullable=True),
        sa.Column("voice_duration_seconds", sa.Integer(), nullable=True),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "((conversation_id IS NOT NULL AND channel_id IS NULL) OR "
            "(conversation_id IS NULL AND channel_id IS NOT NULL))",
            name="ck_message_single_scope",
        ),
        sa.CheckConstraint("kind IN ('text', 'voice')", name="ck_message_kind"),
        sa.ForeignKeyConstraint(["channel_id"], ["channels.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["conversation_id"], ["conversations.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["sender_user_id"], ["users.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["tenant_id"], ["organizations.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "tenant_id", "sender_user_id", "client_message_id", name="uq_message_idempotency"
        ),
    )
    for column in (
        "tenant_id",
        "conversation_id",
        "channel_id",
        "sender_user_id",
        "created_at",
        "expires_at",
    ):
        op.create_index(f"ix_messages_{column}", "messages", [column], unique=False)

    op.create_table(
        "message_receipts",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("tenant_id", sa.Integer(), nullable=False),
        sa.Column("message_id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("delivered_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("read_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["message_id"], ["messages.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["tenant_id"], ["organizations.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("message_id", "user_id", name="uq_message_receipt_user"),
    )
    for column in ("tenant_id", "message_id", "user_id"):
        op.create_index(f"ix_message_receipts_{column}", "message_receipts", [column], unique=False)


def downgrade() -> None:
    for column in ("user_id", "message_id", "tenant_id"):
        op.drop_index(f"ix_message_receipts_{column}", table_name="message_receipts")
    op.drop_table("message_receipts")
    for column in (
        "expires_at",
        "created_at",
        "sender_user_id",
        "channel_id",
        "conversation_id",
        "tenant_id",
    ):
        op.drop_index(f"ix_messages_{column}", table_name="messages")
    op.drop_table("messages")
    for column in ("user_id", "conversation_id", "tenant_id"):
        op.drop_index(f"ix_conversation_members_{column}", table_name="conversation_members")
    op.drop_table("conversation_members")
    op.drop_index("ix_conversations_tenant_id", table_name="conversations")
    op.drop_table("conversations")
