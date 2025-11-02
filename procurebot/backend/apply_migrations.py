"""Direct migration script for Supabase PostgreSQL"""
import os
import psycopg2
from urllib.parse import urlparse

SUPABASE_URL = "https://vvuxekbdazlgbdzelmpy.supabase.co"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ2dXhla2JkYXpsZ2JkemVsbXB5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE3NzA4MzAsImV4cCI6MjA3NzM0NjgzMH0.xjdAOFWAGm2nfaxvQvCRqy3DGJVvIVpYvd84HlJoi3c"

# Extract project ref from URL
project_ref = "vvuxekbdazlgbdzelmpy"

# Construct PostgreSQL connection string
# Supabase PostgreSQL is at db.<project>.supabase.co:5432
DB_URL = f"postgresql://postgres.{project_ref}:YOUR_DB_PASSWORD@aws-0-us-west-1.pooler.supabase.com:6543/postgres"

print("Creating migration SQL...")

migration_sql = """
-- Migration: 001_initial_schema
-- Description: Create core tables for ProcureBot/PropertyPro

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Tenants table (multi-tenant architecture)
CREATE TABLE IF NOT EXISTS tenants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    domain VARCHAR(255) UNIQUE NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'active',
    settings JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'user',
    mfa_enabled BOOLEAN DEFAULT FALSE,
    mfa_secret VARCHAR(255),
    status VARCHAR(50) NOT NULL DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(tenant_id, email)
);

-- Client agents table (Electron desktop agents)
CREATE TABLE IF NOT EXISTS client_agents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    agent_id VARCHAR(255) NOT NULL,
    machine_fingerprint VARCHAR(255) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'active',
    last_heartbeat TIMESTAMP WITH TIME ZONE,
    capabilities JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(tenant_id, agent_id)
);

-- Agent sessions table (WebSocket connections)
CREATE TABLE IF NOT EXISTS agent_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_agent_id UUID NOT NULL REFERENCES client_agents(id) ON DELETE CASCADE,
    session_token VARCHAR(255) NOT NULL UNIQUE,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    ended_at TIMESTAMP WITH TIME ZONE,
    status VARCHAR(50) NOT NULL DEFAULT 'active'
);

-- Procurement requests table (conversation-driven procurement)
CREATE TABLE IF NOT EXISTS procurement_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    conversation_id VARCHAR(255) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'in_progress',
    intent VARCHAR(100) NOT NULL,
    extracted_items JSONB DEFAULT '[]'::jsonb,
    supplier_preferences JSONB DEFAULT '{}'::jsonb,
    total_estimated_cost DECIMAL(10, 2),
    conversation_context JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Audit logs table (compliance and security)
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(100) NOT NULL,
    resource_id VARCHAR(255),
    details JSONB DEFAULT '{}'::jsonb,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_users_tenant_id ON users(tenant_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_client_agents_tenant_id ON client_agents(tenant_id);
CREATE INDEX IF NOT EXISTS idx_client_agents_user_id ON client_agents(user_id);
CREATE INDEX IF NOT EXISTS idx_procurement_requests_tenant_id ON procurement_requests(tenant_id);
CREATE INDEX IF NOT EXISTS idx_procurement_requests_user_id ON procurement_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_procurement_requests_conversation_id ON procurement_requests(conversation_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant_id ON audit_logs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);

-- Enable Row Level Security (RLS)
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE procurement_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE tenants IS 'Multi-tenant organizations';
COMMENT ON TABLE users IS 'User accounts with zero credential storage';
COMMENT ON TABLE client_agents IS 'Desktop Electron agents for browser automation';
COMMENT ON TABLE procurement_requests IS 'Conversational AI-driven procurement requests';
COMMENT ON TABLE audit_logs IS 'Security and compliance audit trail';
"""

print("\n" + "="*80)
print("MIGRATION SQL READY")
print("="*80)
print("\nTo apply this migration to Supabase:")
print("1. Go to: https://supabase.com/dashboard/project/vvuxekbdazlgbdzelmpy/sql")
print("2. Click 'SQL Editor'")
print("3. Paste the SQL above")
print("4. Click 'Run'")
print("\nOR provide the database password to run automatically.")
print("="*80)

# Try to connect if password is available
db_password = os.getenv("SUPABASE_DB_PASSWORD")
if db_password:
    print("\nAttempting to apply migration...")
    try:
        conn_str = f"postgresql://postgres.{project_ref}:{db_password}@aws-0-us-west-1.pooler.supabase.com:6543/postgres"
        conn = psycopg2.connect(conn_str)
        cur = conn.cursor()
        cur.execute(migration_sql)
        conn.commit()
        cur.close()
        conn.close()
        print("✅ Migration applied successfully!")
    except Exception as e:
        print(f"❌ Error: {e}")
        print("\nPlease apply manually via Supabase SQL Editor")
else:
    print("\n📝 Save this SQL to apply via Supabase Dashboard:")
    print("\nmigration_001_initial_schema.sql")
    with open("migration_001_initial_schema.sql", "w") as f:
        f.write(migration_sql)
    print("✅ SQL saved to migration_001_initial_schema.sql")
