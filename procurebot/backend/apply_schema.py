"""Apply database schema to Supabase."""
import asyncio
import asyncpg
import sys

async def apply_schema():
    """Apply all database tables."""
    
    conn = await asyncpg.connect(
        host='db.vvuxekbdazlgbdzelmpy.supabase.co',
        port=5432,
        user='postgres',
        password='postgres',
        database='postgres'
    )
    
    try:
        print("Applying database schema...")
        
        # 1. Create tenants table
        await conn.execute("""
            CREATE TABLE IF NOT EXISTS tenants (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                name VARCHAR(255) NOT NULL,
                domain VARCHAR(255) UNIQUE,
                subscription_tier VARCHAR(50) NOT NULL DEFAULT 'starter',
                subscription_status VARCHAR(50) NOT NULL DEFAULT 'active',
                settings JSONB NOT NULL DEFAULT '{}',
                billing_info JSONB NOT NULL DEFAULT '{}',
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
                deleted_at TIMESTAMP WITH TIME ZONE,
                CONSTRAINT valid_subscription_tier CHECK (subscription_tier IN ('starter', 'professional', 'enterprise')),
                CONSTRAINT valid_subscription_status CHECK (subscription_status IN ('active', 'suspended', 'cancelled'))
            );
        """)
        print("✓ Created tenants table")
        
        await conn.execute("CREATE INDEX IF NOT EXISTS idx_tenants_domain ON tenants(domain);")
        await conn.execute("CREATE INDEX IF NOT EXISTS idx_tenants_subscription ON tenants(subscription_tier, subscription_status);")
        print("✓ Created tenants indexes")
        
        # 2. Create users table
        await conn.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
                email VARCHAR(255) NOT NULL,
                first_name VARCHAR(255) NOT NULL,
                last_name VARCHAR(255) NOT NULL,
                role VARCHAR(50) NOT NULL DEFAULT 'user',
                permissions JSONB NOT NULL DEFAULT '{}',
                preferences JSONB NOT NULL DEFAULT '{}',
                auth_provider VARCHAR(50) NOT NULL DEFAULT 'email',
                auth_provider_id VARCHAR(255),
                last_login_at TIMESTAMP WITH TIME ZONE,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
                deleted_at TIMESTAMP WITH TIME ZONE,
                CONSTRAINT users_tenant_email_unique UNIQUE (tenant_id, email),
                CONSTRAINT valid_role CHECK (role IN ('admin', 'manager', 'user', 'readonly'))
            );
        """)
        print("✓ Created users table")
        
        await conn.execute("CREATE INDEX IF NOT EXISTS idx_users_tenant ON users(tenant_id);")
        await conn.execute("CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);")
        print("✓ Created users indexes")
        
        # 3. Create client_agents table
        await conn.execute("""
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
                capabilities JSONB NOT NULL DEFAULT '[]',
                performance_metrics JSONB NOT NULL DEFAULT '{}',
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
                CONSTRAINT valid_agent_status CHECK (status IN ('online', 'offline', 'error', 'updating'))
            );
        """)
        print("✓ Created client_agents table")
        
        await conn.execute("CREATE INDEX IF NOT EXISTS idx_agents_user ON client_agents(user_id);")
        await conn.execute("CREATE INDEX IF NOT EXISTS idx_agents_status ON client_agents(status, last_seen_at);")
        print("✓ Created agent indexes")
        
        # 4. Create procurement_requests table
        await conn.execute("""
            CREATE TABLE IF NOT EXISTS procurement_requests (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
                user_id UUID NOT NULL REFERENCES users(id),
                property_id UUID,
                building_id UUID,
                description TEXT NOT NULL,
                item_category VARCHAR(100),
                quantity INTEGER,
                urgency VARCHAR(50) NOT NULL DEFAULT 'standard',
                budget_max NUMERIC(10,2),
                conversation_context JSONB NOT NULL DEFAULT '{}',
                extracted_entities JSONB NOT NULL DEFAULT '{}',
                status VARCHAR(50) NOT NULL DEFAULT 'draft',
                priority INTEGER NOT NULL DEFAULT 5,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
                CONSTRAINT valid_urgency CHECK (urgency IN ('low', 'standard', 'high', 'urgent', 'emergency')),
                CONSTRAINT positive_quantity CHECK (quantity IS NULL OR quantity > 0)
            );
        """)
        print("✓ Created procurement_requests table")
        
        await conn.execute("CREATE INDEX IF NOT EXISTS idx_procurement_tenant ON procurement_requests(tenant_id);")
        await conn.execute("CREATE INDEX IF NOT EXISTS idx_procurement_status ON procurement_requests(status, urgency);")
        print("✓ Created procurement indexes")
        
        # Verify tables created
        tables = await conn.fetch("""
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name IN ('tenants', 'users', 'client_agents', 'procurement_requests')
        """)
        
        print(f"\n✓ Schema applied successfully! Created {len(tables)} tables:")
        for table in tables:
            print(f"  - {table['table_name']}")
        
        return True
        
    except Exception as e:
        print(f"✗ Error applying schema: {e}", file=sys.stderr)
        return False
    finally:
        await conn.close()

if __name__ == "__main__":
    success = asyncio.run(apply_schema())
    sys.exit(0 if success else 1)
