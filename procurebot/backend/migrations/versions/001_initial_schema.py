"""Initial database schema migration - Zero credential storage architecture.

CRITICAL: This migration implements zero supplier credential storage.
All supplier authentication occurs locally via client agent.
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = '001_initial_schema'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Create initial database schema with multi-tenant architecture."""
    
    # 1. Create tenants table
    op.create_table(
        'tenants',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('domain', sa.String(255), unique=True),
        sa.Column('subscription_tier', sa.String(50), nullable=False, server_default='starter'),
        sa.Column('subscription_status', sa.String(50), nullable=False, server_default='active'),
        sa.Column('settings', postgresql.JSONB, nullable=False, server_default='{}'),
        sa.Column('billing_info', postgresql.JSONB, nullable=False, server_default='{}'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('deleted_at', sa.DateTime(timezone=True)),
    )
    op.create_index('idx_tenants_domain', 'tenants', ['domain'])
    op.create_index('idx_tenants_subscription', 'tenants', ['subscription_tier', 'subscription_status'])

    # 2. Create users table
    op.create_table(
        'users',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('tenant_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('email', sa.String(255), nullable=False),
        sa.Column('first_name', sa.String(255), nullable=False),
        sa.Column('last_name', sa.String(255), nullable=False),
        sa.Column('role', sa.String(50), nullable=False, server_default='user'),
        sa.Column('permissions', postgresql.JSONB, nullable=False, server_default='{}'),
        sa.Column('preferences', postgresql.JSONB, nullable=False, server_default='{}'),
        sa.Column('auth_provider', sa.String(50), nullable=False, server_default='email'),
        sa.Column('auth_provider_id', sa.String(255)),
        sa.Column('last_login_at', sa.DateTime(timezone=True)),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('deleted_at', sa.DateTime(timezone=True)),
        sa.ForeignKeyConstraint(['tenant_id'], ['tenants.id'], ondelete='CASCADE'),
        sa.UniqueConstraint('tenant_id', 'email', name='users_tenant_email_unique'),
    )
    op.create_index('idx_users_tenant', 'users', ['tenant_id'])
    op.create_index('idx_users_email', 'users', ['email'])
    op.create_index('idx_users_auth_provider', 'users', ['auth_provider', 'auth_provider_id'])

    # 3. Create client_agents table (NO CREDENTIALS)
    op.create_table(
        'client_agents',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('user_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('tenant_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('agent_version', sa.String(50), nullable=False),
        sa.Column('platform', sa.String(50), nullable=False),
        sa.Column('device_fingerprint', sa.String(255), unique=True, nullable=False),
        sa.Column('device_name', sa.String(255)),
        sa.Column('last_seen_at', sa.DateTime(timezone=True)),
        sa.Column('status', sa.String(50), nullable=False, server_default='offline'),
        sa.Column('capabilities', postgresql.JSONB, nullable=False, server_default='[]'),
        sa.Column('performance_metrics', postgresql.JSONB, nullable=False, server_default='{}'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['tenant_id'], ['tenants.id'], ondelete='CASCADE'),
    )
    op.create_index('idx_agents_user', 'client_agents', ['user_id'])
    op.create_index('idx_agents_tenant', 'client_agents', ['tenant_id'])
    op.create_index('idx_agents_status', 'client_agents', ['status', 'last_seen_at'])

    # 4. Create agent_sessions table (NO CREDENTIALS)
    op.create_table(
        'agent_sessions',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('agent_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('supplier_domain', sa.String(255), nullable=False),
        sa.Column('session_status', sa.String(50), nullable=False, server_default='unknown'),
        sa.Column('last_login_check', sa.DateTime(timezone=True)),
        sa.Column('session_health_score', sa.Float, nullable=False, server_default='1.0'),
        sa.Column('automation_success_rate', sa.Float, nullable=False, server_default='1.0'),
        sa.Column('notes', sa.Text),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('expires_at', sa.DateTime(timezone=True)),
        sa.ForeignKeyConstraint(['agent_id'], ['client_agents.id'], ondelete='CASCADE'),
        sa.UniqueConstraint('agent_id', 'supplier_domain', name='unique_agent_supplier'),
        sa.CheckConstraint(
            "session_status IN ('active', 'expired', 'unknown', 'blocked', 'error')",
            name='valid_session_status'
        ),
    )
    op.create_index('idx_agent_sessions_supplier', 'agent_sessions', ['supplier_domain', 'session_status'])
    op.create_index('idx_agent_sessions_health', 'agent_sessions', ['session_health_score', 'last_login_check'])

    # 5. Create procurement_requests table
    op.create_table(
        'procurement_requests',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('tenant_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('user_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('property_id', postgresql.UUID(as_uuid=True)),
        sa.Column('building_id', postgresql.UUID(as_uuid=True)),
        sa.Column('description', sa.Text, nullable=False),
        sa.Column('item_category', sa.String(100)),
        sa.Column('quantity', sa.Integer),
        sa.Column('unit_of_measure', sa.String(50)),
        sa.Column('urgency', sa.String(50), nullable=False, server_default='standard'),
        sa.Column('budget_max', sa.Float),
        sa.Column('delivery_date', sa.DateTime(timezone=True)),
        sa.Column('special_requirements', sa.Text),
        sa.Column('conversation_context', postgresql.JSONB, nullable=False, server_default='{}'),
        sa.Column('extracted_entities', postgresql.JSONB, nullable=False, server_default='{}'),
        sa.Column('status', sa.String(50), nullable=False, server_default='draft'),
        sa.Column('priority', sa.Integer, nullable=False, server_default='5'),
        sa.Column('approval_status', sa.String(50), nullable=False, server_default='pending'),
        sa.Column('approved_by', postgresql.UUID(as_uuid=True)),
        sa.Column('approved_at', sa.DateTime(timezone=True)),
        sa.Column('search_initiated_at', sa.DateTime(timezone=True)),
        sa.Column('search_completed_at', sa.DateTime(timezone=True)),
        sa.Column('suppliers_searched', postgresql.JSONB, nullable=False, server_default='[]'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['tenant_id'], ['tenants.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id']),
        sa.ForeignKeyConstraint(['approved_by'], ['users.id']),
        sa.CheckConstraint(
            "urgency IN ('low', 'standard', 'high', 'urgent', 'emergency')",
            name='valid_urgency'
        ),
        sa.CheckConstraint(
            "approval_status IN ('pending', 'approved', 'rejected', 'not_required')",
            name='valid_approval_status'
        ),
        sa.CheckConstraint("quantity IS NULL OR quantity > 0", name='positive_quantity'),
        sa.CheckConstraint("budget_max IS NULL OR budget_max > 0", name='positive_budget'),
    )
    op.create_index('idx_procurement_tenant', 'procurement_requests', ['tenant_id'])
    op.create_index('idx_procurement_user', 'procurement_requests', ['user_id'])
    op.create_index('idx_procurement_status', 'procurement_requests', ['status', 'urgency'])
    op.create_index('idx_procurement_approval', 'procurement_requests', ['approval_status', 'budget_max'])

    # 6. Create audit_logs table for compliance
    op.create_table(
        'audit_logs',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('tenant_id', postgresql.UUID(as_uuid=True)),
        sa.Column('user_id', postgresql.UUID(as_uuid=True)),
        sa.Column('agent_id', postgresql.UUID(as_uuid=True)),
        sa.Column('action_type', sa.String(100), nullable=False),
        sa.Column('resource_type', sa.String(100), nullable=False),
        sa.Column('resource_id', postgresql.UUID(as_uuid=True)),
        sa.Column('http_method', sa.String(10)),
        sa.Column('endpoint', sa.String(500)),
        sa.Column('user_agent', sa.Text),
        sa.Column('ip_address', postgresql.INET),
        sa.Column('old_values', postgresql.JSONB),
        sa.Column('new_values', postgresql.JSONB),
        sa.Column('session_id', sa.String(255)),
        sa.Column('request_id', sa.String(255)),
        sa.Column('correlation_id', sa.String(255)),
        sa.Column('status_code', sa.Integer),
        sa.Column('success', sa.Boolean),
        sa.Column('error_message', sa.Text),
        sa.Column('request_timestamp', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('response_time_ms', sa.Integer),
        sa.Column('contains_pii', sa.Boolean, nullable=False, server_default='false'),
        sa.Column('retention_period_days', sa.Integer, nullable=False, server_default='2555'),
        sa.ForeignKeyConstraint(['tenant_id'], ['tenants.id']),
        sa.ForeignKeyConstraint(['user_id'], ['users.id']),
        sa.ForeignKeyConstraint(['agent_id'], ['client_agents.id']),
        sa.CheckConstraint(
            "action_type IN ('create', 'read', 'update', 'delete', 'authenticate', 'authorize', 'search', 'negotiate', 'order')",
            name='valid_action_type'
        ),
    )
    op.create_index('idx_audit_tenant', 'audit_logs', ['tenant_id'])
    op.create_index('idx_audit_user', 'audit_logs', ['user_id'])
    op.create_index('idx_audit_timestamp', 'audit_logs', ['request_timestamp'])
    op.create_index('idx_audit_action', 'audit_logs', ['action_type', 'resource_type'])
    op.create_index('idx_audit_compliance', 'audit_logs', ['contains_pii', 'retention_period_days'])


def downgrade() -> None:
    """Drop all tables in reverse order."""
    op.drop_table('audit_logs')
    op.drop_table('procurement_requests')
    op.drop_table('agent_sessions')
    op.drop_table('client_agents')
    op.drop_table('users')
    op.drop_table('tenants')
