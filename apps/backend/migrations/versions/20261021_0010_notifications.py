"""Transactional notification outbox for commerce lifecycle."""

from alembic import op

from app.db.schema import metadata

revision = "20261021_0010"
down_revision = "20261021_0009"
branch_labels = None
depends_on = None


def upgrade() -> None:
    metadata.tables["notification_outbox"].create(bind=op.get_bind(), checkfirst=True)


def downgrade() -> None:
    metadata.tables["notification_outbox"].drop(bind=op.get_bind(), checkfirst=True)
