"""Create observations and incident history."""

import sqlalchemy as sa
from alembic import op

revision = "0001"
down_revision = None


def upgrade() -> None:
    op.create_table(
        "snapshots",
        sa.Column("source", sa.String(40), primary_key=True),
        sa.Column("observed", sa.DateTime(timezone=True), primary_key=True),
        sa.Column("published", sa.DateTime(timezone=True), nullable=False),
        sa.Column("data", sa.JSON, nullable=False),
    )
    op.create_table(
        "incidents",
        sa.Column("source", sa.String(40), primary_key=True),
        sa.Column("key", sa.String(40), primary_key=True),
        sa.Column("started", sa.DateTime(timezone=True), nullable=False),
        sa.Column("published", sa.DateTime(timezone=True), nullable=False),
        sa.Column("observed", sa.DateTime(timezone=True), nullable=False),
        sa.Column("data", sa.JSON, nullable=False),
    )
    op.create_index("ix_source_started", "incidents", ["source", "started"])
    if op.get_bind().dialect.name == "postgresql":
        op.execute("""DO $$
        BEGIN
        IF current_user='owner' THEN
          GRANT SELECT ON snapshots,incidents TO reader;
          GRANT SELECT, INSERT, DELETE ON snapshots TO writer;
          GRANT SELECT, INSERT, UPDATE ON incidents TO writer;
        END IF;
        END $$""")


def downgrade() -> None:
    op.drop_table("incidents")
    op.drop_table("snapshots")
