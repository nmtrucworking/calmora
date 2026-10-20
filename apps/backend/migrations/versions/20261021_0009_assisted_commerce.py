"""Add customer-approved quotes and orders for COD or bank transfer."""

from alembic import op

from app.db.schema import metadata

revision = "20261021_0009"
down_revision = "20260722_0008"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    for name in ("commerce_quotes", "orders", "order_events"):
        metadata.tables[name].create(bind=bind, checkfirst=True)


def downgrade() -> None:
    bind = op.get_bind()
    for name in ("order_events", "orders", "commerce_quotes"):
        metadata.tables[name].drop(bind=bind, checkfirst=True)
