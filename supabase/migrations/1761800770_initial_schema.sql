-- Migration: initial_schema
-- Created at: 1761800770

-- Migration: 001_initial_schema
-- Description: Create core tables for ProcureBot/PropertyPro with zero credential storage

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Tenants table (multi-tenant architecture)
CREATE TABLE IF NOT EXISTS tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    domain VARCHAR(255) UNIQUE NOT NULL,
    subscription_tier VARCHAR(50) NOT NULL DEFAULT 'starter',
    subscription_status VARCHAR(50) NOT NULL DEFAULT 'active',
    settings JSONB NOT NULL DEFAULT '{}'::jsonb,
    billing_info JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_tenants_domain ON tenants(domain);
CREATE INDEX IF NOT EXISTS idx_tenants_subscription ON tenants(subscription_tier, subscription_status);

-- 2. Users table (NO PASSWORD STORAGE - using Supabase Auth)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    first_name VARCHAR(255) NOT NULL,
    last_name VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'user',
    permissions JSONB NOT NULL DEFAULT '{}'::jsonb,
    preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
    auth_provider VARCHAR(50) NOT NULL DEFAULT 'email',
    auth_provider_id VARCHAR(255),
    last_login_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at TIMESTAMP WITH TIME ZONE,
    UNIQUE(tenant_id, email)
);

CREATE INDEX IF NOT EXISTS idx_users_tenant ON users(tenant_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_auth_provider ON users(auth_provider, auth_provider_id);

-- 3. Client agents table (Electron desktop agents - NO CREDENTIALS)
CREATE TABLE IF NOT EXISTS client_agents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    agent_version VARCHAR(50) NOT NULL,
    platform VARCHAR(50) NOT NULL,
    device_fingerprint VARCHAR(255) UNIQUE NOT NULL,
    device_name VARCHAR(255),
    last_seen_at TIMESTAMP WITH TIME ZONE,
    status VARCHAR(50) NOT NULL DEFAULT 'offline',
    capabilities JSONB NOT NULL DEFAULT '[]'::jsonb,
    performance_metrics JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_agents_user ON client_agents(user_id);
CREATE INDEX IF NOT EXISTS idx_agents_tenant ON client_agents(tenant_id);
CREATE INDEX IF NOT EXISTS idx_agents_status ON client_agents(status, last_seen_at);

-- 4. Agent sessions table (supplier session management - NO CREDENTIALS)
CREATE TABLE IF NOT EXISTS agent_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agent_id UUID NOT NULL REFERENCES client_agents(id) ON DELETE CASCADE,
    supplier_domain VARCHAR(255) NOT NULL,
    session_status VARCHAR(50) NOT NULL DEFAULT 'unknown',
    last_login_check TIMESTAMP WITH TIME ZONE,
    session_health_score FLOAT NOT NULL DEFAULT 1.0,
    automation_success_rate FLOAT NOT NULL DEFAULT 1.0,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE,
    UNIQUE(agent_id, supplier_domain),
    CHECK (session_status IN ('active', 'expired', 'unknown', 'blocked', 'error'))
);

CREATE INDEX IF NOT EXISTS idx_agent_sessions_supplier ON agent_sessions(supplier_domain, session_status);
CREATE INDEX IF NOT EXISTS idx_agent_sessions_health ON agent_sessions(session_health_score, last_login_check);

-- 5. Procurement requests table
CREATE TABLE IF NOT EXISTS procurement_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id),
    property_id UUID,
    building_id UUID,
    description TEXT NOT NULL,
    item_category VARCHAR(100),
    quantity INTEGER,
    unit_of_measure VARCHAR(50),
    urgency VARCHAR(50) NOT NULL DEFAULT 'standard',
    budget_max FLOAT,
    delivery_date TIMESTAMP WITH TIME ZONE,
    special_requirements TEXT,
    conversation_context JSONB NOT NULL DEFAULT '{}'::jsonb,
    extracted_entities JSONB NOT NULL DEFAULT '{}'::jsonb,
    status VARCHAR(50) NOT NULL DEFAULT 'draft',
    priority INTEGER NOT NULL DEFAULT 5,
    approval_status VARCHAR(50) NOT NULL DEFAULT 'pending',
    approved_by UUID REFERENCES users(id),
    approved_at TIMESTAMP WITH TIME ZONE,
    search_initiated_at TIMESTAMP WITH TIME ZONE,
    search_completed_at TIMESTAMP WITH TIME ZONE,
    suppliers_searched JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CHECK (urgency IN ('low', 'standard', 'high', 'urgent', 'emergency')),
    CHECK (approval_status IN ('pending', 'approved', 'rejected', 'not_required')),
    CHECK (quantity IS NULL OR quantity > 0),
    CHECK (budget_max IS NULL OR budget_max > 0)
);

CREATE INDEX IF NOT EXISTS idx_procurement_tenant ON procurement_requests(tenant_id);
CREATE INDEX IF NOT EXISTS idx_procurement_user ON procurement_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_procurement_status ON procurement_requests(status, urgency);
CREATE INDEX IF NOT EXISTS idx_procurement_approval ON procurement_requests(approval_status, budget_max);

-- 6. Audit logs table for compliance
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID REFERENCES tenants(id),
    user_id UUID REFERENCES users(id),
    agent_id UUID REFERENCES client_agents(id),
    action_type VARCHAR(100) NOT NULL,
    resource_type VARCHAR(100) NOT NULL,
    resource_id UUID,
    http_method VARCHAR(10),
    endpoint VARCHAR(500),
    user_agent TEXT,
    ip_address INET,
    old_values JSONB,
    new_values JSONB,
    session_id VARCHAR(255),
    request_id VARCHAR(255),
    correlation_id VARCHAR(255),
    status_code INTEGER,
    success BOOLEAN,
    error_message TEXT,
    request_timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    response_time_ms INTEGER,
    contains_pii BOOLEAN NOT NULL DEFAULT false,
    retention_period_days INTEGER NOT NULL DEFAULT 2555,
    CHECK (action_type IN ('create', 'read', 'update', 'delete', 'authenticate', 'authorize', 'search', 'negotiate', 'order'))
);

CREATE INDEX IF NOT EXISTS idx_audit_tenant ON audit_logs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_audit_user ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON audit_logs(request_timestamp);
CREATE INDEX IF NOT EXISTS idx_audit_action ON audit_logs(action_type, resource_type);
CREATE INDEX IF NOT EXISTS idx_audit_compliance ON audit_logs(contains_pii, retention_period_days);

-- Comments for documentation
COMMENT ON TABLE tenants IS 'Multi-tenant organizations with subscription management';
COMMENT ON TABLE users IS 'User accounts - credentials managed by Supabase Auth';
COMMENT ON TABLE client_agents IS 'Desktop Electron agents for browser automation - NO CREDENTIALS STORED';
COMMENT ON TABLE agent_sessions IS 'Supplier session management - credentials managed locally on client agent';
COMMENT ON TABLE procurement_requests IS 'Conversational AI-driven procurement requests';
COMMENT ON TABLE audit_logs IS 'Security and compliance audit trail (SOC 2, GDPR, CCPA)';;