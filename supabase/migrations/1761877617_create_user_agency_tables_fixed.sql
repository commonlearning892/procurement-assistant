-- Migration: create_user_agency_tables_fixed
-- Created at: 1761877617

-- User Agency Compliance Tables
-- Implements P1 fixes for session ownership enforcement and compliance monitoring

-- User Agency Compliance Tracking Table
CREATE TABLE IF NOT EXISTS user_agency_compliance (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    session_id UUID NOT NULL,
    user_id TEXT NOT NULL,
    client_ip TEXT,
    user_agent TEXT,
    validation_timestamp TIMESTAMPTZ DEFAULT now(),
    compliance_status TEXT NOT NULL CHECK (compliance_status IN ('VALIDATED', 'FAILED', 'PENDING')),
    checks_performed JSONB DEFAULT '[]',
    browser_extension_id TEXT,
    supplier_session_ids JSONB DEFAULT '[]',
    compliance_score INTEGER DEFAULT 100 CHECK (compliance_score >= 0 AND compliance_score <= 100),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Automation Sessions Table for Policy Engine
CREATE TABLE IF NOT EXISTS automation_sessions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    search_session_id UUID NOT NULL,
    user_id TEXT NOT NULL,
    suppliers JSONB DEFAULT '[]',
    automation_rules JSONB DEFAULT '{}',
    compliance_status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (compliance_status IN ('ACTIVE', 'PAUSED', 'COMPLETED', 'FAILED')),
    user_agency_verified BOOLEAN DEFAULT FALSE,
    ip_validation_passed BOOLEAN DEFAULT FALSE,
    extension_connectivity BOOLEAN DEFAULT FALSE,
    kill_switch_active BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT now(),
    expires_at TIMESTAMPTZ NOT NULL,
    completed_at TIMESTAMPTZ,
    total_actions INTEGER DEFAULT 0,
    compliance_violations INTEGER DEFAULT 0,
    audit_trail JSONB DEFAULT '[]'
);

-- Policy Rules Table for Dynamic Loading
CREATE TABLE IF NOT EXISTS policy_rules (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    supplier_name TEXT NOT NULL,
    rule_type TEXT NOT NULL CHECK (rule_type IN ('RATE_LIMIT', 'AUTH_REQUIRED', 'ANTI_BOT', 'SESSION_TIMEOUT', 'ALLOWED_ACTIONS', 'USER_AGENCY', 'TRANSPARENCY', 'AUDIT_TRAIL')),
    rule_config JSONB NOT NULL,
    priority INTEGER DEFAULT 1,
    enabled BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    expires_at TIMESTAMPTZ
);

-- Supplier Automation Profiles
CREATE TABLE IF NOT EXISTS supplier_profiles (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    supplier_name TEXT UNIQUE NOT NULL,
    display_name TEXT NOT NULL,
    base_url TEXT NOT NULL,
    login_url TEXT,
    search_url TEXT,
    allowed_actions JSONB DEFAULT '[]',
    rate_limit_config JSONB DEFAULT '{}',
    anti_detection_config JSONB DEFAULT '{}',
    session_config JSONB DEFAULT '{}',
    compliance_requirements JSONB DEFAULT '{}',
    enabled BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Session Monitoring and Health
CREATE TABLE IF NOT EXISTS session_monitoring (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    automation_session_id UUID NOT NULL REFERENCES automation_sessions(id),
    monitoring_type TEXT NOT NULL CHECK (monitoring_type IN ('IP_CHANGE', 'EXTENSION_DISCONNECT', 'USER_INTERVENTION', 'COMPLIANCE_VIOLATION', 'PERFORMANCE_DEGRADATION')),
    detection_timestamp TIMESTAMPTZ DEFAULT now(),
    severity TEXT NOT NULL CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    details JSONB DEFAULT '{}',
    resolved BOOLEAN DEFAULT FALSE,
    resolved_at TIMESTAMPTZ,
    resolution_action TEXT,
    user_notified BOOLEAN DEFAULT FALSE
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_agency_compliance_session_id ON user_agency_compliance(session_id);
CREATE INDEX IF NOT EXISTS idx_user_agency_compliance_user_id ON user_agency_compliance(user_id);
CREATE INDEX IF NOT EXISTS idx_user_agency_compliance_timestamp ON user_agency_compliance(validation_timestamp);

CREATE INDEX IF NOT EXISTS idx_automation_sessions_search_session_id ON automation_sessions(search_session_id);
CREATE INDEX IF NOT EXISTS idx_automation_sessions_user_id ON automation_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_automation_sessions_status ON automation_sessions(compliance_status);
CREATE INDEX IF NOT EXISTS idx_automation_sessions_expires_at ON automation_sessions(expires_at);

CREATE INDEX IF NOT EXISTS idx_policy_rules_supplier_name ON policy_rules(supplier_name);
CREATE INDEX IF NOT EXISTS idx_policy_rules_type ON policy_rules(rule_type);
CREATE INDEX IF NOT EXISTS idx_policy_rules_enabled ON policy_rules(enabled);

CREATE INDEX IF NOT EXISTS idx_supplier_profiles_name ON supplier_profiles(supplier_name);
CREATE INDEX IF NOT EXISTS idx_supplier_profiles_enabled ON supplier_profiles(enabled);

CREATE INDEX IF NOT EXISTS idx_session_monitoring_automation_session_id ON session_monitoring(automation_session_id);
CREATE INDEX IF NOT EXISTS idx_session_monitoring_type ON session_monitoring(monitoring_type);
CREATE INDEX IF NOT EXISTS idx_session_monitoring_severity ON session_monitoring(severity);

-- Enable Row Level Security (RLS)
ALTER TABLE user_agency_compliance ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE policy_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE supplier_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_monitoring ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_agency_compliance
CREATE POLICY "Users can view their own compliance records" ON user_agency_compliance
    FOR SELECT USING (user_id = auth.jwt() ->> 'sub'::text OR user_id = 'demo-user');

CREATE POLICY "System can insert compliance records" ON user_agency_compliance
    FOR INSERT WITH CHECK (true);

-- RLS Policies for automation_sessions
CREATE POLICY "Users can view their own automation sessions" ON automation_sessions
    FOR SELECT USING (user_id = auth.jwt() ->> 'sub'::text OR user_id = 'demo-user');

CREATE POLICY "System can manage automation sessions" ON automation_sessions
    FOR ALL USING (true);

-- RLS Policies for policy_rules (read-only for users)
CREATE POLICY "Users can view enabled policy rules" ON policy_rules
    FOR SELECT USING (enabled = true);

CREATE POLICY "System can manage policy rules" ON policy_rules
    FOR ALL USING (true);

-- RLS Policies for supplier_profiles (read-only for users)
CREATE POLICY "Users can view enabled supplier profiles" ON supplier_profiles
    FOR SELECT USING (enabled = true);

CREATE POLICY "System can manage supplier profiles" ON supplier_profiles
    FOR ALL USING (true);

-- RLS Policies for session_monitoring
CREATE POLICY "Users can view monitoring for their sessions" ON session_monitoring
    FOR SELECT USING (
        automation_session_id IN (
            SELECT id FROM automation_sessions 
            WHERE user_id = auth.jwt() ->> 'sub'::text OR user_id = 'demo-user'
        )
    );

CREATE POLICY "System can manage session monitoring" ON session_monitoring
    FOR ALL USING (true);

-- Insert default supplier profiles
INSERT INTO supplier_profiles (supplier_name, display_name, base_url, login_url, search_url, allowed_actions, rate_limit_config, anti_detection_config, session_config) VALUES
('HD Supply', 'HD Supply Solutions', 'https://www.hdsupply.com', 'https://www.hdsupply.com/login', 'https://www.hdsupply.com/search',
 '["login", "search", "browse", "cart_check"]',
 '{"requests": 15, "window": "1m", "burst": 3}',
 '{"userAgentRotation": true, "viewportRandomization": true, "requestDelays": true}',
 '{"timeout": 3600, "refreshInterval": 1800, "heartbeat": 300}'),
 
('Grainger', 'Grainger Industrial Supply', 'https://www.grainger.com', 'https://www.grainger.com/login', 'https://www.grainger.com/catalog/search',
 '["login", "search", "compare", "price_check"]',
 '{"requests": 20, "window": "1m", "burst": 5}',
 '{"userAgentRotation": false, "viewportRandomization": false, "requestDelays": true}',
 '{"timeout": 7200, "refreshInterval": 3600, "heartbeat": 600}'),
 
('Lowes', 'Lowe''s Pro Supply', 'https://www.lowes.com', 'https://www.lowes.com/login', 'https://www.lowes.com/catalog/search',
 '["login", "search", "inventory_check", "pricing"]',
 '{"requests": 10, "window": "1m", "burst": 2}',
 '{"userAgentRotation": true, "viewportRandomization": true, "requestDelays": true}',
 '{"timeout": 1800, "refreshInterval": 900, "heartbeat": 300}')
ON CONFLICT (supplier_name) DO NOTHING;

-- Insert default policy rules
INSERT INTO policy_rules (supplier_name, rule_type, rule_config, priority) VALUES
('HD Supply', 'RATE_LIMIT', '{"requests": 15, "window": "1m", "burst": 3}', 1),
('HD Supply', 'AUTH_REQUIRED', '{"required": true, "method": "form", "twoFactor": false}', 1),
('HD Supply', 'ANTI_BOT', '{"enabled": true, "stealthMode": true, "userAgentRotation": true}', 2),

('Grainger', 'RATE_LIMIT', '{"requests": 20, "window": "1m", "burst": 5}', 1),
('Grainger', 'AUTH_REQUIRED', '{"required": true, "method": "oauth", "twoFactor": false}', 1),
('Grainger', 'ANTI_BOT', '{"enabled": true, "stealthMode": false, "userAgentRotation": false}', 2),

('Lowes', 'RATE_LIMIT', '{"requests": 10, "window": "1m", "burst": 2}', 1),
('Lowes', 'AUTH_REQUIRED', '{"required": true, "method": "form", "twoFactor": true}', 1),
('Lowes', 'ANTI_BOT', '{"enabled": true, "stealthMode": true, "userAgentRotation": true}', 2),

('ALL', 'USER_AGENCY', '{"required": true, "sessionOwnership": true, "ipAttribution": true}', 1),
('ALL', 'TRANSPARENCY', '{"realTimeLogging": true, "userVisibility": true, "killSwitch": true}', 1),
('ALL', 'AUDIT_TRAIL', '{"required": true, "retentionDays": 90, "detailLevel": "comprehensive"}', 2)
ON CONFLICT DO NOTHING;

-- Create trigger functions for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_user_agency_compliance_updated_at BEFORE UPDATE ON user_agency_compliance FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_automation_sessions_updated_at BEFORE UPDATE ON automation_sessions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_policy_rules_updated_at BEFORE UPDATE ON policy_rules FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_supplier_profiles_updated_at BEFORE UPDATE ON supplier_profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();;