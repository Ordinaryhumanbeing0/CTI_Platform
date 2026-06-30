"""Add CVE enrichment fields

Revision ID: 9b2c7d1e4f6a
Revises: 28fbc2070673
Create Date: 2026-06-30 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '9b2c7d1e4f6a'
down_revision = '28fbc2070673'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('cves', sa.Column('attack_vector', sa.String(length=20), nullable=True))
    op.add_column('cves', sa.Column('attack_complexity', sa.String(length=20), nullable=True))
    op.add_column('cves', sa.Column('privileges_required', sa.String(length=20), nullable=True))
    op.add_column('cves', sa.Column('user_interaction', sa.String(length=20), nullable=True))
    op.add_column('cves', sa.Column('scope', sa.String(length=20), nullable=True))
    op.add_column('cves', sa.Column('confidentiality_impact', sa.String(length=20), nullable=True))
    op.add_column('cves', sa.Column('integrity_impact', sa.String(length=20), nullable=True))
    op.add_column('cves', sa.Column('availability_impact', sa.String(length=20), nullable=True))
    op.add_column('cves', sa.Column('cwe', sa.String(length=50), nullable=True))
    op.add_column('cves', sa.Column('references', sa.Text(), nullable=True))


def downgrade():
    op.drop_column('cves', 'references')
    op.drop_column('cves', 'cwe')
    op.drop_column('cves', 'availability_impact')
    op.drop_column('cves', 'integrity_impact')
    op.drop_column('cves', 'confidentiality_impact')
    op.drop_column('cves', 'scope')
    op.drop_column('cves', 'user_interaction')
    op.drop_column('cves', 'privileges_required')
    op.drop_column('cves', 'attack_complexity')
    op.drop_column('cves', 'attack_vector')
