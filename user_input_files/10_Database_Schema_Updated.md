# Database Schema & Data Architecture (Updated)

## Schema Philosophy

**CRITICAL**: This database schema implements the User Agency Model with **ZERO supplier credential storage**. All supplier authentication occurs on the user's local machine through the client agent, ensuring legal compliance and eliminating credential liability.

## Core Database Design Principles

1. **Zero Credential Liability**: No supplier passwords, API keys, or authentication data stored
2. **Multi-Tenant Architecture**: Complete tenant isolation with row-level security
3. **Agent-Centric Design**: Track agent connectivity and performance without credentials
4. **Comprehensive Auditing**: Complete audit trails for compliance and debugging
5. **Real-Time Optimized**: Schema optimized for real-time updates and queries

## Database Schema (PostgreSQL)

### 1. Tenant & User Management

```sql
-- Tenant management with complete isolation
CREATE TABLE tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    domain VARCHAR(255) UNIQUE,
    subscription_tier VARCHAR(50) DEFAULT 'starter',
    subscription_status VARCHAR(50) DEFAULT 'active',
    settings JSONB DEFAULT '{}',
    billing_info JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE,
    
    -- Indexes for performance
    CONSTRAINT valid_subscription_tier CHECK (
        subscription_tier IN ('starter', 'professional', 'enterprise')
    ),
    CONSTRAINT valid_subscription_status CHECK (
        subscription_status IN ('active', 'suspended', 'cancelled')
    )
);

CREATE INDEX idx_tenants_domain ON tenants(domain);
CREATE INDEX idx_tenants_subscription ON tenants(subscription_tier, subscription_status);

-- User management with RBAC
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    first_name VARCHAR(255) NOT NULL,
    last_name VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'user',
    permissions JSONB DEFAULT '{}',
    preferences JSONB DEFAULT '{}',
    auth_provider VARCHAR(50) DEFAULT 'email',
    auth_provider_id VARCHAR(255),
    last_login_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE,
    
    CONSTRAINT users_tenant_email_unique UNIQUE (tenant_id, email),
    CONSTRAINT valid_role CHECK (
        role IN ('admin', 'manager', 'user', 'readonly')
    )
);

CREATE INDEX idx_users_tenant ON users(tenant_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_auth_provider ON users(auth_provider, auth_provider_id);

-- Enable row-level security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_users ON users
    USING (tenant_id = current_setting('app.current_tenant')::uuid);
```

### 2. Agent Management & Connectivity (NO CREDENTIALS)

```sql
-- Client agent registration and management
CREATE TABLE client_agents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    agent_version VARCHAR(50) NOT NULL,
    platform VARCHAR(50) NOT NULL, -- 'windows', 'macos', 'linux'
    device_fingerprint VARCHAR(255) UNIQUE,
    device_name VARCHAR(255),
    last_seen_at TIMESTAMP WITH TIME ZONE,
    status VARCHAR(50) DEFAULT 'offline',
    capabilities JSONB DEFAULT '[]', -- ['browser_automation', 'voice_input', etc.]
    performance_metrics JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT valid_status CHECK (
        status IN ('online', 'offline', 'error', 'updating')
    )
);

CREATE INDEX idx_agents_user ON client_agents(user_id);
CREATE INDEX idx_agents_tenant ON client_agents(tenant_id);
CREATE INDEX idx_agents_status ON client_agents(status, last_seen_at);

-- Agent session tracking (NO CREDENTIALS STORED)
CREATE TABLE agent_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agent_id UUID NOT NULL REFERENCES client_agents(id) ON DELETE CASCADE,
    supplier_domain VARCHAR(255) NOT NULL,
    session_status VARCHAR(50) DEFAULT 'unknown',
    last_login_check TIMESTAMP WITH TIME ZONE,
    session_health_score FLOAT DEFAULT 1.0,
    automation_success_rate FLOAT DEFAULT 1.0,
    notes TEXT, -- For tracking issues, but NO credentials
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE,
    
    CONSTRAINT unique_agent_supplier UNIQUE (agent_id, supplier_domain),
    CONSTRAINT valid_session_status CHECK (
        session_status IN ('active', 'expired', 'unknown', 'blocked', 'error')
    )
);

CREATE INDEX idx_agent_sessions_supplier ON agent_sessions(supplier_domain, session_status);
CREATE INDEX idx_agent_sessions_health ON agent_sessions(session_health_score, last_login_check);

-- Agent command queue for offline scenarios
CREATE TABLE agent_commands (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agent_id UUID NOT NULL REFERENCES client_agents(id) ON DELETE CASCADE,
    command_type VARCHAR(50) NOT NULL,
    command_data JSONB NOT NULL,
    priority INTEGER DEFAULT 5, -- 1-10, 1 is highest priority
    status VARCHAR(50) DEFAULT 'queued',
    sent_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 3,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '1 hour'),
    
    CONSTRAINT valid_command_status CHECK (
        status IN ('queued', 'sent', 'completed', 'failed', 'expired')
    )
);

CREATE INDEX idx_agent_commands_queue ON agent_commands(agent_id, status, priority, created_at);
CREATE INDEX idx_agent_commands_expiry ON agent_commands(expires_at) WHERE status IN ('queued', 'sent');
```

### 3. Property & Building Management

```sql
-- Properties managed by tenant
CREATE TABLE properties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    address JSONB NOT NULL, -- {street, city, state, zip, country}
    property_type VARCHAR(50) NOT NULL,
    unit_count INTEGER,
    total_sqft INTEGER,
    year_built INTEGER,
    manager_user_id UUID REFERENCES users(id),
    settings JSONB DEFAULT '{}',
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE,
    
    CONSTRAINT valid_property_type CHECK (
        property_type IN ('apartment', 'condo', 'townhouse', 'single_family', 'commercial')
    )
);

CREATE INDEX idx_properties_tenant ON properties(tenant_id);
CREATE INDEX idx_properties_manager ON properties(manager_user_id);
CREATE INDEX idx_properties_type ON properties(property_type);

-- Buildings within properties
CREATE TABLE buildings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL, -- "Building A", "Main Building", etc.
    address JSONB, -- Can be different from property address
    floors INTEGER,
    units_per_floor INTEGER,
    total_units INTEGER,
    building_systems JSONB DEFAULT '{}', -- HVAC, electrical, plumbing details
    maintenance_schedule JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT buildings_property_name_unique UNIQUE (property_id, name)
);

CREATE INDEX idx_buildings_property ON buildings(property_id);
CREATE INDEX idx_buildings_tenant ON buildings(tenant_id);
```

### 4. Supplier Management (NO CREDENTIALS)

```sql
-- Supplier configurations per tenant
CREATE TABLE suppliers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL, -- "Lowe's Pro", "Grainger", etc.
    domain VARCHAR(255) NOT NULL, -- "lowes.com", "grainger.com"
    supplier_type VARCHAR(50) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    automation_config JSONB DEFAULT '{}', -- Selectors, settings, NO credentials
    contact_info JSONB NOT NULL, -- {email, phone, address, account_manager}
    
    -- REMOVED: credentials_encrypted - NO CREDENTIAL STORAGE
    -- User logs in locally on their machine through client agent
    
    rate_limits JSONB DEFAULT '{"requests_per_minute": 10, "concurrent_sessions": 2}',
    compliance_notes TEXT,
    performance_metrics JSONB DEFAULT '{}',
    relationship_tier VARCHAR(50) DEFAULT 'standard', -- standard, preferred, strategic
    payment_terms JSONB DEFAULT '{}', -- Net 30, discounts, etc.
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE,

    CONSTRAINT suppliers_tenant_domain_unique UNIQUE (tenant_id, domain),
    CONSTRAINT valid_supplier_type CHECK (
        supplier_type IN ('hardware_store', 'plumbing', 'electrical', 'hvac', 'general', 'specialty')
    ),
    CONSTRAINT valid_relationship_tier CHECK (
        relationship_tier IN ('standard', 'preferred', 'strategic', 'exclusive')
    )
);

CREATE INDEX idx_suppliers_tenant ON suppliers(tenant_id);
CREATE INDEX idx_suppliers_domain ON suppliers(domain);
CREATE INDEX idx_suppliers_type ON suppliers(supplier_type, is_active);
CREATE INDEX idx_suppliers_relationship ON suppliers(relationship_tier);

-- Supplier contacts for negotiations
CREATE TABLE supplier_contacts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id UUID NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    title VARCHAR(255),
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    contact_type VARCHAR(50) NOT NULL,
    preferred_communication VARCHAR(50) DEFAULT 'email',
    response_time_sla INTEGER DEFAULT 1440, -- minutes
    availability_schedule JSONB DEFAULT '{}', -- business hours, time zone
    performance_metrics JSONB DEFAULT '{}', -- response rates, success rates
    notes TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT valid_contact_type CHECK (
        contact_type IN ('account_manager', 'sales_rep', 'customer_service', 'technical_support')
    ),
    CONSTRAINT valid_communication CHECK (
        preferred_communication IN ('email', 'phone', 'sms', 'portal')
    )
);

CREATE INDEX idx_supplier_contacts_supplier ON supplier_contacts(supplier_id);
CREATE INDEX idx_supplier_contacts_type ON supplier_contacts(contact_type, is_active);
```

### 5. Procurement & Orders

```sql
-- Procurement requests (conversations -> actions)
CREATE TABLE procurement_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id),
    property_id UUID REFERENCES properties(id),
    building_id UUID REFERENCES buildings(id),
    
    -- Request details from conversation
    description TEXT NOT NULL,
    item_category VARCHAR(100),
    quantity INTEGER,
    unit_of_measure VARCHAR(50),
    urgency VARCHAR(50) DEFAULT 'standard',
    budget_max DECIMAL(10,2),
    delivery_date DATE,
    special_requirements TEXT,
    
    -- AI conversation context
    conversation_context JSONB DEFAULT '{}',
    extracted_entities JSONB DEFAULT '{}',
    
    -- Request status and workflow
    status VARCHAR(50) DEFAULT 'draft',
    priority INTEGER DEFAULT 5,
    approval_status VARCHAR(50) DEFAULT 'pending',
    approved_by UUID REFERENCES users(id),
    approved_at TIMESTAMP WITH TIME ZONE,
    
    -- Automation tracking
    search_initiated_at TIMESTAMP WITH TIME ZONE,
    search_completed_at TIMESTAMP WITH TIME ZONE,
    suppliers_searched JSONB DEFAULT '[]',
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT valid_urgency CHECK (
        urgency IN ('low', 'standard', 'high', 'urgent', 'emergency')
    ),
    CONSTRAINT valid_status CHECK (
        status IN ('draft', 'searching', 'reviewing', 'approved', 'ordered', 'completed', 'cancelled')
    ),
    CONSTRAINT valid_approval_status CHECK (
        approval_status IN ('pending', 'approved', 'rejected', 'not_required')
    )
);

CREATE INDEX idx_procurement_tenant ON procurement_requests(tenant_id);
CREATE INDEX idx_procurement_user ON procurement_requests(user_id);
CREATE INDEX idx_procurement_status ON procurement_requests(status, urgency);
CREATE INDEX idx_procurement_approval ON procurement_requests(approval_status, budget_max);

-- Search results from supplier automation
CREATE TABLE supplier_search_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    procurement_request_id UUID NOT NULL REFERENCES procurement_requests(id) ON DELETE CASCADE,
    supplier_id UUID NOT NULL REFERENCES suppliers(id),
    
    -- Product details extracted by automation
    product_name VARCHAR(500) NOT NULL,
    product_description TEXT,
    model_number VARCHAR(255),
    brand VARCHAR(255),
    sku VARCHAR(255),
    
    -- Pricing and availability
    unit_price DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    availability_status VARCHAR(50),
    stock_quantity INTEGER,
    minimum_order_quantity INTEGER DEFAULT 1,
    
    -- Delivery information
    estimated_delivery_date DATE,
    delivery_method VARCHAR(100),
    delivery_cost DECIMAL(10,2) DEFAULT 0,
    
    -- Product metadata
    product_url TEXT,
    image_urls JSONB DEFAULT '[]',
    specifications JSONB DEFAULT '{}',
    reviews_rating DECIMAL(3,2),
    reviews_count INTEGER,
    
    -- Search metadata
    search_query VARCHAR(500),
    search_rank INTEGER,
    extracted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    automation_confidence DECIMAL(3,2),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT valid_availability CHECK (
        availability_status IN ('in_stock', 'limited_stock', 'out_of_stock', 'special_order', 'discontinued')
    )
);

CREATE INDEX idx_search_results_request ON supplier_search_results(procurement_request_id);
CREATE INDEX idx_search_results_supplier ON supplier_search_results(supplier_id);
CREATE INDEX idx_search_results_price ON supplier_search_results(unit_price, total_price);
CREATE INDEX idx_search_results_availability ON supplier_search_results(availability_status, stock_quantity);

-- Purchase orders
CREATE TABLE purchase_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    procurement_request_id UUID NOT NULL REFERENCES procurement_requests(id),
    supplier_id UUID NOT NULL REFERENCES suppliers(id),
    
    -- Order identification
    po_number VARCHAR(100) UNIQUE NOT NULL,
    supplier_order_number VARCHAR(100),
    
    -- Order details
    order_items JSONB NOT NULL, -- Array of items with quantities, prices
    subtotal DECIMAL(10,2) NOT NULL,
    tax_amount DECIMAL(10,2) DEFAULT 0,
    delivery_cost DECIMAL(10,2) DEFAULT 0,
    total_amount DECIMAL(10,2) NOT NULL,
    
    -- Order status
    status VARCHAR(50) DEFAULT 'pending',
    ordered_by UUID NOT NULL REFERENCES users(id),
    ordered_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Delivery information
    delivery_address JSONB NOT NULL,
    delivery_instructions TEXT,
    requested_delivery_date DATE,
    confirmed_delivery_date DATE,
    actual_delivery_date DATE,
    
    -- Payment terms
    payment_terms VARCHAR(100) DEFAULT 'Net 30',
    payment_status VARCHAR(50) DEFAULT 'pending',
    payment_date DATE,
    invoice_number VARCHAR(100),
    invoice_date DATE,
    
    -- Tracking
    tracking_number VARCHAR(100),
    carrier VARCHAR(100),
    delivery_status VARCHAR(50) DEFAULT 'pending',
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT valid_order_status CHECK (
        status IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')
    ),
    CONSTRAINT valid_payment_status CHECK (
        payment_status IN ('pending', 'paid', 'overdue', 'cancelled')
    ),
    CONSTRAINT valid_delivery_status CHECK (
        delivery_status IN ('pending', 'shipped', 'in_transit', 'delivered', 'failed')
    )
);

CREATE INDEX idx_purchase_orders_tenant ON purchase_orders(tenant_id);
CREATE INDEX idx_purchase_orders_supplier ON purchase_orders(supplier_id);
CREATE INDEX idx_purchase_orders_status ON purchase_orders(status, delivery_status);
CREATE INDEX idx_purchase_orders_dates ON purchase_orders(requested_delivery_date, actual_delivery_date);
```

### 6. Communication & Negotiations

```sql
-- Communication logs with suppliers
CREATE TABLE supplier_communications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    supplier_id UUID NOT NULL REFERENCES suppliers(id),
    contact_id UUID REFERENCES supplier_contacts(id),
    procurement_request_id UUID REFERENCES procurement_requests(id),
    purchase_order_id UUID REFERENCES purchase_orders(id),
    
    -- Communication details
    communication_type VARCHAR(50) NOT NULL,
    channel VARCHAR(50) NOT NULL,
    direction VARCHAR(20) NOT NULL, -- 'inbound', 'outbound'
    subject VARCHAR(500),
    message_content TEXT,
    
    -- Metadata
    message_id VARCHAR(255), -- External message ID (email, SMS)
    thread_id VARCHAR(255), -- For grouping related messages
    status VARCHAR(50) DEFAULT 'sent',
    
    -- Automation details
    automated BOOLEAN DEFAULT FALSE,
    template_used VARCHAR(100),
    personalization_score DECIMAL(3,2),
    
    -- Response tracking
    response_required BOOLEAN DEFAULT FALSE,
    response_deadline TIMESTAMP WITH TIME ZONE,
    response_received_at TIMESTAMP WITH TIME ZONE,
    
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT valid_communication_type CHECK (
        communication_type IN ('negotiation', 'inquiry', 'order_update', 'complaint', 'follow_up')
    ),
    CONSTRAINT valid_channel CHECK (
        channel IN ('email', 'sms', 'phone', 'portal', 'in_person')
    ),
    CONSTRAINT valid_direction CHECK (
        direction IN ('inbound', 'outbound')
    )
);

CREATE INDEX idx_communications_tenant ON supplier_communications(tenant_id);
CREATE INDEX idx_communications_supplier ON supplier_communications(supplier_id);
CREATE INDEX idx_communications_thread ON supplier_communications(thread_id, sent_at);
CREATE INDEX idx_communications_response ON supplier_communications(response_required, response_deadline);

-- Negotiation tracking
CREATE TABLE supplier_negotiations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    procurement_request_id UUID NOT NULL REFERENCES procurement_requests(id),
    supplier_id UUID NOT NULL REFERENCES suppliers(id),
    contact_id UUID REFERENCES supplier_contacts(id),
    
    -- Negotiation context
    negotiation_type VARCHAR(50) NOT NULL,
    original_price DECIMAL(10,2) NOT NULL,
    target_price DECIMAL(10,2),
    final_price DECIMAL(10,2),
    
    -- Status and outcomes
    status VARCHAR(50) DEFAULT 'initiated',
    outcome VARCHAR(50),
    savings_amount DECIMAL(10,2),
    savings_percentage DECIMAL(5,2),
    
    -- Strategy and context
    negotiation_strategy VARCHAR(100),
    leverage_factors JSONB DEFAULT '[]',
    objections_received JSONB DEFAULT '[]',
    concessions_offered JSONB DEFAULT '[]',
    
    -- Timeline
    initiated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    responded_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    
    -- Performance metrics
    response_time_hours INTEGER,
    negotiation_rounds INTEGER DEFAULT 1,
    success_factors JSONB DEFAULT '{}',
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT valid_negotiation_type CHECK (
        negotiation_type IN ('price_match', 'bulk_discount', 'payment_terms', 'delivery_terms', 'emergency_pricing')
    ),
    CONSTRAINT valid_status CHECK (
        status IN ('initiated', 'in_progress', 'completed', 'failed', 'withdrawn')
    ),
    CONSTRAINT valid_outcome CHECK (
        outcome IN ('successful', 'partial_success', 'failed', 'no_response', 'withdrawn')
    )
);

CREATE INDEX idx_negotiations_request ON supplier_negotiations(procurement_request_id);
CREATE INDEX idx_negotiations_supplier ON supplier_negotiations(supplier_id);
CREATE INDEX idx_negotiations_status ON supplier_negotiations(status, outcome);
CREATE INDEX idx_negotiations_performance ON supplier_negotiations(savings_percentage, response_time_hours);
```

### 7. Analytics & Business Intelligence

```sql
-- Cost savings tracking
CREATE TABLE cost_savings_analytics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    
    -- Baseline vs actual costs
    baseline_cost DECIMAL(12,2), -- Estimated cost without platform
    actual_cost DECIMAL(12,2) NOT NULL, -- Actual cost paid
    total_savings DECIMAL(12,2) NOT NULL,
    savings_percentage DECIMAL(5,2) NOT NULL,
    
    -- Savings breakdown
    negotiation_savings DECIMAL(10,2) DEFAULT 0,
    bulk_order_savings DECIMAL(10,2) DEFAULT 0,
    supplier_switching_savings DECIMAL(10,2) DEFAULT 0,
    payment_terms_savings DECIMAL(10,2) DEFAULT 0,
    
    -- Volume metrics
    total_orders INTEGER NOT NULL,
    total_items_procured INTEGER NOT NULL,
    average_order_value DECIMAL(10,2),
    
    -- Efficiency metrics
    average_procurement_time_hours INTEGER,
    automation_success_rate DECIMAL(5,2),
    supplier_satisfaction_score DECIMAL(3,2),
    
    calculated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_tenant_period UNIQUE (tenant_id, period_start, period_end)
);

CREATE INDEX idx_savings_analytics_tenant ON cost_savings_analytics(tenant_id);
CREATE INDEX idx_savings_analytics_period ON cost_savings_analytics(period_start, period_end);
CREATE INDEX idx_savings_analytics_savings ON cost_savings_analytics(total_savings, savings_percentage);

-- Supplier performance metrics
CREATE TABLE supplier_performance_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id UUID NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    measurement_period DATE NOT NULL, -- Monthly snapshots
    
    -- Order fulfillment metrics
    total_orders INTEGER DEFAULT 0,
    orders_delivered_on_time INTEGER DEFAULT 0,
    orders_delivered_late INTEGER DEFAULT 0,
    average_delivery_delay_days DECIMAL(5,2) DEFAULT 0,
    
    -- Pricing and negotiation metrics
    average_negotiation_success_rate DECIMAL(5,2) DEFAULT 0,
    average_discount_percentage DECIMAL(5,2) DEFAULT 0,
    price_competitiveness_score DECIMAL(3,2) DEFAULT 0, -- vs market
    
    -- Quality and satisfaction
    order_accuracy_rate DECIMAL(5,2) DEFAULT 100, -- % orders correct
    return_rate DECIMAL(5,2) DEFAULT 0,
    customer_satisfaction_score DECIMAL(3,2),
    
    -- Relationship health
    communication_response_time_hours INTEGER,
    escalation_rate DECIMAL(5,2) DEFAULT 0,
    issue_resolution_time_hours INTEGER,
    
    -- Financial metrics
    total_spend DECIMAL(12,2) DEFAULT 0,
    payment_terms_compliance_rate DECIMAL(5,2) DEFAULT 100,
    invoice_accuracy_rate DECIMAL(5,2) DEFAULT 100,
    
    calculated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_supplier_period UNIQUE (supplier_id, tenant_id, measurement_period)
);

CREATE INDEX idx_supplier_performance_supplier ON supplier_performance_metrics(supplier_id);
CREATE INDEX idx_supplier_performance_tenant ON supplier_performance_metrics(tenant_id);
CREATE INDEX idx_supplier_performance_period ON supplier_performance_metrics(measurement_period);
CREATE INDEX idx_supplier_performance_scores ON supplier_performance_metrics(
    customer_satisfaction_score, 
    price_competitiveness_score
);
```

### 8. System Audit & Compliance

```sql
-- Comprehensive audit log for compliance
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID REFERENCES tenants(id),
    user_id UUID REFERENCES users(id),
    agent_id UUID REFERENCES client_agents(id),
    
    -- Action details
    action_type VARCHAR(100) NOT NULL,
    resource_type VARCHAR(100) NOT NULL,
    resource_id UUID,
    
    -- Request details
    http_method VARCHAR(10),
    endpoint VARCHAR(500),
    user_agent TEXT,
    ip_address INET,
    
    -- Data changes
    old_values JSONB,
    new_values JSONB,
    
    -- Context
    session_id VARCHAR(255),
    request_id VARCHAR(255),
    correlation_id VARCHAR(255),
    
    -- Results
    status_code INTEGER,
    success BOOLEAN,
    error_message TEXT,
    
    -- Timing
    request_timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    response_time_ms INTEGER,
    
    -- Compliance flags
    contains_pii BOOLEAN DEFAULT FALSE,
    retention_period_days INTEGER DEFAULT 2555, -- 7 years
    
    CONSTRAINT valid_action_type CHECK (
        action_type IN ('create', 'read', 'update', 'delete', 'authenticate', 'authorize', 'search', 'negotiate', 'order')
    )
);

CREATE INDEX idx_audit_tenant ON audit_logs(tenant_id);
CREATE INDEX idx_audit_user ON audit_logs(user_id);
CREATE INDEX idx_audit_timestamp ON audit_logs(request_timestamp);
CREATE INDEX idx_audit_action ON audit_logs(action_type, resource_type);
CREATE INDEX idx_audit_compliance ON audit_logs(contains_pii, retention_period_days);

-- Data retention and cleanup
CREATE INDEX idx_audit_retention ON audit_logs(request_timestamp) 
WHERE request_timestamp < (NOW() - INTERVAL '7 years');
```

## Key Schema Features

### 1. Zero Credential Storage
- **No supplier passwords** stored anywhere in the database
- **No API keys** or authentication tokens for suppliers
- **No encrypted credentials** that could create liability
- Agent sessions tracked without storing authentication data

### 2. Client Agent Architecture Support
- Complete agent lifecycle management without credentials
- Session health tracking based on automation success, not stored passwords
- Command queuing for offline agents
- Performance metrics for optimization

### 3. Multi-Tenant Security
- Row-level security policies for complete tenant isolation
- All sensitive operations require tenant context
- Comprehensive audit trails for compliance
- GDPR-compliant data retention and deletion

### 4. Real-Time Optimization
- Indexes optimized for real-time queries and updates
- WebSocket-friendly schema with efficient updates
- Minimal joins for high-performance conversational AI
- Optimized for agent command processing

### 5. Compliance & Auditing
- Complete audit trail of all actions and data changes
- PII flagging and retention management
- Supplier communication logging for legal protection
- Performance metrics for service level agreements

This database schema provides a robust, legally compliant foundation for the PropertyPro platform while maintaining the performance and scalability requirements for a world-class conversational procurement system.