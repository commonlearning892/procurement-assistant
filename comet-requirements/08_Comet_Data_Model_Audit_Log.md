# Comet Data Model & Audit Log

## Database Schema

### Core Tables

#### Tasks Table

```sql
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    intent TEXT NOT NULL,
    status task_status NOT NULL DEFAULT 'pending',
    priority INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    error_message TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    CONSTRAINT valid_priority CHECK (priority BETWEEN 1 AND 5)
);

CREATE TYPE task_status AS ENUM (
    'pending',
    'validated',
    'running',
    'succeeded',
    'failed',
    'cancelled',
    'paused'
);

CREATE INDEX idx_tasks_user_status ON tasks(user_id, status);
CREATE INDEX idx_tasks_created_at ON tasks(created_at DESC);
```

#### Task Steps Table

```sql
CREATE TABLE task_steps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    step_number INTEGER NOT NULL,
    action TEXT NOT NULL,
    description TEXT,
    supplier TEXT,
    selector TEXT,
    input_data JSONB,
    output_data JSONB,
    status step_status NOT NULL DEFAULT 'pending',
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    duration_ms INTEGER,
    error_message TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(task_id, step_number)
);

CREATE TYPE step_status AS ENUM (
    'pending',
    'running',
    'succeeded',
    'failed',
    'skipped'
);

CREATE INDEX idx_task_steps_task_id ON task_steps(task_id);
CREATE INDEX idx_task_steps_status ON task_steps(status);
```

#### Suppliers Table

```sql
CREATE TABLE suppliers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT UNIQUE NOT NULL,
    domain TEXT UNIQUE NOT NULL,
    display_name TEXT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    rate_limit_rpm INTEGER DEFAULT 20,
    max_session_minutes INTEGER DEFAULT 60,
    allowed_hours_start TIME DEFAULT '08:00',
    allowed_hours_end TIME DEFAULT '20:00',
    selectors JSONB DEFAULT '{}'::jsonb,
    policies JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_suppliers_domain ON suppliers(domain);
CREATE INDEX idx_suppliers_active ON suppliers(is_active);
```

#### Product Prices Table

```sql
CREATE TABLE product_prices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id UUID NOT NULL REFERENCES suppliers(id),
    task_id UUID REFERENCES tasks(id),
    product_name TEXT NOT NULL,
    product_sku TEXT,
    price DECIMAL(10, 2) NOT NULL,
    currency TEXT DEFAULT 'USD',
    availability TEXT,
    in_stock BOOLEAN,
    quantity_available INTEGER,
    url TEXT,
    last_checked TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    screenshot_url TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_product_prices_supplier ON product_prices(supplier_id);
CREATE INDEX idx_product_prices_product ON product_prices(product_name);
CREATE INDEX idx_product_prices_task ON product_prices(task_id);
CREATE INDEX idx_product_prices_last_checked ON product_prices(last_checked DESC);
```

#### User Sessions Table

```sql
CREATE TABLE user_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    supplier_id UUID NOT NULL REFERENCES suppliers(id),
    session_start TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    session_end TIMESTAMP WITH TIME ZONE,
    ip_address INET,
    user_agent TEXT,
    is_active BOOLEAN DEFAULT true,
    total_actions INTEGER DEFAULT 0,
    metadata JSONB DEFAULT '{}'::jsonb
);

CREATE INDEX idx_user_sessions_user_supplier ON user_sessions(user_id, supplier_id);
CREATE INDEX idx_user_sessions_active ON user_sessions(is_active);
```

#### Policy Violations Table

```sql
CREATE TABLE policy_violations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID NOT NULL REFERENCES tasks(id),
    step_id UUID REFERENCES task_steps(id),
    violation_type TEXT NOT NULL,
    severity violation_severity NOT NULL,
    description TEXT NOT NULL,
    policy_rule TEXT,
    resolved BOOLEAN DEFAULT false,
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolved_by UUID,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TYPE violation_severity AS ENUM (
    'low',
    'medium',
    'high',
    'critical'
);

CREATE INDEX idx_policy_violations_task ON policy_violations(task_id);
CREATE INDEX idx_policy_violations_severity ON policy_violations(severity);
CREATE INDEX idx_policy_violations_unresolved ON policy_violations(resolved) WHERE resolved = false;
```

#### Kill Switch Events Table

```sql
CREATE TABLE kill_switch_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    task_id UUID REFERENCES tasks(id),
    event_type kill_switch_type NOT NULL,
    trigger_method TEXT NOT NULL,
    ip_address INET,
    user_agent TEXT,
    description TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TYPE kill_switch_type AS ENUM (
    'manual_hotkey',
    'manual_ui',
    'auto_emergency',
    'timeout'
);

CREATE INDEX idx_kill_switch_user ON kill_switch_events(user_id);
CREATE INDEX idx_kill_switch_task ON kill_switch_events(task_id);
CREATE INDEX idx_kill_switch_created_at ON kill_switch_events(created_at DESC);
```

### Audit Log Tables

#### Audit Events Table (Append-Only)

```sql
CREATE TABLE audit_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type TEXT NOT NULL,
    event_category audit_category NOT NULL,
    user_id UUID,
    task_id UUID,
    session_id UUID,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    ip_address INET,
    user_agent TEXT,
    data JSONB NOT NULL,
    redacted_data JSONB DEFAULT '{}'::jsonb,
    integrity_hash TEXT NOT NULL,
    previous_hash TEXT,
    metadata JSONB DEFAULT '{}'::jsonb
) PARTITION BY RANGE (timestamp);

CREATE TYPE audit_category AS ENUM (
    'task_execution',
    'user_action',
    'system_event',
    'security',
    'compliance',
    'policy',
    'error'
);

-- Create monthly partitions
CREATE TABLE audit_events_2025_01 PARTITION OF audit_events
FOR VALUES FROM ('2025-01-01') TO ('2025-02-01');

CREATE TABLE audit_events_2025_02 PARTITION OF audit_events
FOR VALUES FROM ('2025-02-01') TO ('2025-03-01');

CREATE INDEX idx_audit_events_type ON audit_events(event_type);
CREATE INDEX idx_audit_events_category ON audit_events(event_category);
CREATE INDEX idx_audit_events_user ON audit_events(user_id);
CREATE INDEX idx_audit_events_task ON audit_events(task_id);
CREATE INDEX idx_audit_events_timestamp ON audit_events(timestamp DESC);
```

#### Compliance Reports Table

```sql
CREATE TABLE compliance_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_date DATE NOT NULL,
    period_start TIMESTAMP WITH TIME ZONE NOT NULL,
    period_end TIMESTAMP WITH TIME ZONE NOT NULL,
    total_actions INTEGER DEFAULT 0,
    policy_violations INTEGER DEFAULT 0,
    kill_switch_activations INTEGER DEFAULT 0,
    compliance_score DECIMAL(5, 2) DEFAULT 100.00,
    violations_by_severity JSONB DEFAULT '{}'::jsonb,
    recommendations JSONB DEFAULT '[]'::jsonb,
    generated_by TEXT DEFAULT 'system',
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(report_date)
);

CREATE INDEX idx_compliance_reports_date ON compliance_reports(report_date DESC);
```

## Data Relationships

```mermaid
erDiagram
    tasks ||--o{ task_steps : contains
    tasks ||--o{ product_prices : captures
    tasks ||--o{ policy_violations : generates
    tasks ||--o| kill_switch_events : stopped_by
    
    suppliers ||--o{ product_prices : supplies
    suppliers ||--o{ user_sessions : authenticates
    
    user_sessions ||--o{ audit_events : logged_in
    
    audit_events ||--o| compliance_reports : summarized_in
    policy_violations ||--o| compliance_reports : counted_in
    
    task_steps ||--o{ policy_violations : may_violate
```

## Audit Event Types

### Event Type Definitions

```typescript
type AuditEventType = 
  | 'task_created'
  | 'task_started'
  | 'task_completed'
  | 'task_failed'
  | 'task_cancelled'
  | 'step_executed'
  | 'policy_check'
  | 'policy_violation'
  | 'user_authenticated'
  | 'kill_switch_activated'
  | 'data_extracted'
  | 'session_started'
  | 'session_ended'
  | 'compliance_check'
  | 'error_occurred';

type AuditCategory = 
  | 'task_execution'
  | 'user_action'
  | 'system_event'
  | 'security'
  | 'compliance'
  | 'policy'
  | 'error';
```

### Sample Audit Events

```json
{
  "event_type": "task_started",
  "event_category": "task_execution",
  "user_id": "550e8400-e29b-41d4-a716-446655440000",
  "task_id": "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
  "timestamp": "2025-01-01T10:00:00Z",
  "ip_address": "192.168.1.100",
  "data": {
    "intent": "Find cheapest HVAC filter",
    "priority": 1,
    "estimated_duration": 120
  },
  "redacted_data": {},
  "integrity_hash": "sha256:a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3",
  "metadata": {
    "version": "1.0",
    "source": "orchestrator"
  }
}
```

```json
{
  "event_type": "step_executed",
  "event_category": "task_execution",
  "task_id": "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
  "timestamp": "2025-01-01T10:01:30Z",
  "data": {
    "step_number": 1,
    "action": "navigate",
    "supplier": "hdsupplysolutions.com",
    "url": "https://www.hdsupplysolutions.com",
    "duration_ms": 2500,
    "result": "success"
  },
  "redacted_data": {},
  "integrity_hash": "sha256:b435ee9d0e1c5f9f76e3d7d08d5d4a8f0e7c8b2a9d4f5e6c7d8e9f0a1b2c3d4e5",
  "metadata": {
    "version": "1.0",
    "source": "browser_agent"
  }
}
```

```json
{
  "event_type": "policy_violation",
  "event_category": "compliance",
  "task_id": "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
  "timestamp": "2025-01-01T10:02:15Z",
  "data": {
    "violation_type": "rate_limit_exceeded",
    "supplier": "hdsupplysolutions.com",
    "requested_actions": 35,
    "allowed_actions": 20,
    "time_window_seconds": 60
  },
  "redacted_data": {},
  "integrity_hash": "sha256:c566ff0f1e6d6e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5",
  "metadata": {
    "version": "1.0",
    "source": "policy_engine"
  }
}
```

## Row Level Security (RLS)

### Enable RLS on Tables

```sql
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE policy_violations ENABLE ROW LEVEL SECURITY;
ALTER TABLE kill_switch_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_events ENABLE ROW LEVEL SECURITY;
```

### RLS Policies

```sql
-- Users can only access their own tasks
CREATE POLICY tasks_user_policy ON tasks
    FOR ALL USING (auth.uid() = user_id);

-- Users can only access steps for their tasks
CREATE POLICY task_steps_user_policy ON task_steps
    FOR ALL USING (
        task_id IN (SELECT id FROM tasks WHERE user_id = auth.uid())
    );

-- Users can only view their own sessions
CREATE POLICY user_sessions_user_policy ON user_sessions
    FOR ALL USING (auth.uid() = user_id);

-- Users can only view their own kill switch events
CREATE POLICY kill_switch_user_policy ON kill_switch_events
    FOR ALL USING (auth.uid() = user_id);

-- Audit events: users can view their own events, admins can view all
CREATE POLICY audit_events_policy ON audit_events
    FOR SELECT USING (
        user_id = auth.uid() OR 
        auth.jwt() ->> 'role' = 'admin'
    );

-- Supabase service role can read all for compliance
CREATE POLICY audit_events_service_policy ON audit_events
    FOR ALL USING (auth.role() = 'service_role');
```

## Data Retention Policies

### Retention Rules

```sql
-- Create function for cleanup
CREATE OR REPLACE FUNCTION cleanup_old_data()
RETURNS void AS $$
BEGIN
    -- Delete old completed tasks (keep for 90 days)
    DELETE FROM tasks 
    WHERE status IN ('succeeded', 'failed', 'cancelled')
    AND completed_at < NOW() - INTERVAL '90 days';

    -- Delete old audit events (keep for 1 year)
    DELETE FROM audit_events 
    WHERE timestamp < NOW() - INTERVAL '1 year';

    -- Delete old compliance reports (keep for 3 years)
    DELETE FROM compliance_reports 
    WHERE report_date < CURRENT_DATE - INTERVAL '3 years';

    -- Vacuum tables to reclaim space
    VACUUM ANALYZE tasks;
    VACUUM ANALYZE audit_events;
    VACUUM ANALYZE compliance_reports;
END;
$$ LANGUAGE plpgsql;

-- Schedule cleanup (run daily)
SELECT cron.schedule('cleanup-old-data', '0 2 * * *', 'SELECT cleanup_old_data();');
```

## Data Encryption

### At Rest Encryption

```sql
-- Enable encryption for sensitive columns
ALTER TABLE tasks ALTER COLUMN metadata TYPE bytea 
USING metadata::bytea;

-- Use pgcrypto for sensitive data
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Example: Encrypt sensitive metadata
CREATE OR REPLACE FUNCTION encrypt_metadata(data jsonb)
RETURNS bytea AS $$
BEGIN
    RETURN pgp_sym_encrypt(data::text, current_setting('app.encryption_key'));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### In Transit Encryption

```sql
-- Require SSL for connections
ALTER SYSTEM SET ssl = on;
ALTER SYSTEM SET ssl_cert_file = 'server.crt';
ALTER SYSTEM SET ssl_key_file = 'server.key';
ALTER SYSTEM SET ssl_ca_file = 'ca.crt';
SELECT pg_reload_conf();
```

## Backup and Recovery

### Backup Strategy

```bash
#!/bin/bash
# Daily backup script

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/comet"
DB_NAME="comet_db"

# Create encrypted backup
pg_dump $DB_NAME | \
gzip | \
gpg --symmetric --cipher-algo AES256 \
    --output $BACKUP_DIR/comet_backup_$DATE.sql.gz.gpg

# Upload to secure storage
aws s3 cp $BACKUP_DIR/comet_backup_$DATE.sql.gz.gpg \
    s3://comet-backups/database/

# Keep only last 30 days of backups locally
find $BACKUP_DIR -name "comet_backup_*.sql.gz.gpg" -mtime +30 -delete
```

### Recovery Process

```sql
-- Point-in-time recovery example
-- First, restore base backup
\! gunzip -c /backups/comet/comet_backup_20250101_020000.sql.gz | psql comet_db

-- Apply WAL files to point in time
\! pg_ctl stop -D /var/lib/postgresql/data
\! rm -rf /var/lib/postgresql/data/*
\! tar -xzf /backups/basebackup_20250101.tar.gz -C /var/lib/postgresql/data
\! rm -f /var/lib/postgresql/data/recovery.signal
\! pg_ctl start -D /var/lib/postgresql/data
```

## Monitoring and Metrics

### Key Metrics

```sql
-- Daily compliance score
CREATE VIEW daily_compliance AS
SELECT 
    DATE(timestamp) as report_date,
    COUNT(*) as total_actions,
    COUNT(*) FILTER (WHERE event_type = 'policy_violation') as violations,
    ROUND(
        100.0 * (COUNT(*) - COUNT(*) FILTER (WHERE event_type = 'policy_violation')) / COUNT(*), 
        2
    ) as compliance_score
FROM audit_events 
WHERE event_category = 'task_execution'
GROUP BY DATE(timestamp)
ORDER BY report_date DESC;

-- Top suppliers by usage
CREATE VIEW supplier_usage AS
SELECT 
    s.display_name,
    s.domain,
    COUNT(*) as total_actions,
    COUNT(*) FILTER (WHERE te.status = 'succeeded') as successful_actions,
    ROUND(
        100.0 * COUNT(*) FILTER (WHERE te.status = 'succeeded') / COUNT(*), 
        2
    ) as success_rate
FROM suppliers s
JOIN task_steps ts ON ts.supplier = s.domain
JOIN tasks te ON te.id = ts.task_id
WHERE ts.created_at >= NOW() - INTERVAL '30 days'
GROUP BY s.id, s.display_name, s.domain
ORDER BY total_actions DESC;

-- Kill switch usage by user
CREATE VIEW kill_switch_usage AS
SELECT 
    kse.user_id,
    kse.event_type,
    COUNT(*) as activation_count,
    MAX(kse.created_at) as last_activation
FROM kill_switch_events kse
WHERE kse.created_at >= NOW() - INTERVAL '30 days'
GROUP BY kse.user_id, kse.event_type
ORDER BY activation_count DESC;
```

## Data Access APIs

### RESTful Endpoints

```typescript
// GET /api/tasks - List user's tasks
interface TaskListResponse {
  tasks: Task[];
  total: number;
  page: number;
  pageSize: number;
}

// GET /api/tasks/{id} - Get specific task
interface TaskResponse {
  task: Task;
  steps: TaskStep[];
  prices: ProductPrice[];
  violations: PolicyViolation[];
}

// GET /api/audit-events - Get audit events
interface AuditEventResponse {
  events: AuditEvent[];
  total: number;
  hasMore: boolean;
}

// GET /api/compliance/reports - Get compliance reports
interface ComplianceReportResponse {
  reports: ComplianceReport[];
  summary: {
    averageScore: number;
    totalViolations: number;
    totalKillSwitches: number;
  };
}
```

## Privacy and PII Handling

### PII Detection and Redaction

```typescript
interface PIIRules {
  email: {
    pattern: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
    replacement: '[REDACTED_EMAIL]';
  };
  phone: {
    pattern: /(?:\+?1[-.\s]?)?\(?([0-9]{3})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})/;
    replacement: '[REDACTED_PHONE]';
  };
  creditCard: {
    pattern: /(?:\d[ -]*?){13,16}/;
    replacement: '[REDACTED_CC]';
  };
}

function redactPII(data: any): any {
  const jsonString = JSON.stringify(data);
  let redacted = jsonString;

  for (const [type, rule] of Object.entries(PIIRules)) {
    redacted = redacted.replace(rule.pattern, rule.replacement);
  }

  return JSON.parse(redacted);
}
```

## Compliance Dashboard Queries

### Sample Queries

```sql
-- Compliance score by day (last 30 days)
SELECT 
    DATE(timestamp) as date,
    COUNT(*) as total_actions,
    COUNT(*) FILTER (WHERE event_type = 'policy_violation') as violations,
    ROUND(100.0 * (COUNT(*) - COUNT(*) FILTER (WHERE event_type = 'policy_violation')) / COUNT(*), 2) as score
FROM audit_events
WHERE timestamp >= NOW() - INTERVAL '30 days'
GROUP BY DATE(timestamp)
ORDER BY date;

-- User activity summary
SELECT 
    u.id,
    u.email,
    COUNT(DISTINCT t.id) as total_tasks,
    COUNT(DISTINCT kse.id) as kill_switch_activations,
    COUNT(DISTINCT pv.id) as policy_violations,
    ROUND(100.0 * COUNT(DISTINCT kse.id) / COUNT(DISTINCT t.id), 2) as kill_switch_rate
FROM auth.users u
LEFT JOIN tasks t ON t.user_id = u.id
LEFT JOIN kill_switch_events kse ON kse.user_id = u.id
LEFT JOIN policy_violations pv ON pv.task_id = t.id
WHERE t.created_at >= NOW() - INTERVAL '30 days'
GROUP BY u.id, u.email
ORDER BY total_tasks DESC;

-- Supplier performance metrics
SELECT 
    s.display_name,
    COUNT(ts.*) as total_steps,
    COUNT(ts.*) FILTER (WHERE ts.status = 'succeeded') as successful_steps,
    COUNT(ts.*) FILTER (WHERE ts.status = 'failed') as failed_steps,
    ROUND(100.0 * COUNT(ts.*) FILTER (WHERE ts.status = 'succeeded') / COUNT(ts.*), 2) as success_rate,
    AVG(ts.duration_ms) as avg_duration_ms
FROM suppliers s
JOIN task_steps ts ON ts.supplier = s.domain
WHERE ts.created_at >= NOW() - INTERVAL '7 days'
GROUP BY s.id, s.display_name
ORDER BY success_rate DESC;
```

This comprehensive data model ensures:
- **Complete audit trail** with tamper-evident logging
- **User privacy protection** through data redaction and RLS
- **Compliance monitoring** with automated reporting
- **Performance optimization** with proper indexing
- **Data retention** policies for legal requirements
- **Security** through encryption and access controls
