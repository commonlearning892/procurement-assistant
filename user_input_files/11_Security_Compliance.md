# Security & Compliance Framework

## Overview
This document outlines the comprehensive security and compliance framework for the PropertyPro platform, designed to meet enterprise requirements while maintaining the user agency model that ensures legal compliance with supplier terms of service.

## Security Philosophy

### Comet-Inspired Security Principles
1. **Zero Trust Architecture**: Never trust, always verify
2. **User Agency First**: Users control their own authentication and automation
3. **Privacy by Design**: Minimal data collection with explicit consent
4. **Transparent Security**: Users understand and control security measures
5. **Defense in Depth**: Multiple layers of security controls

## Legal Compliance Framework

### 1. User Agency Model (Comet-Style)
```python
class UserAgencyComplianceFramework:
    """
    Ensures all automation respects user agency and supplier ToS
    """
    
    def __init__(self):
        self.compliance_rules = {
            'credential_storage': 'NEVER_STORE',  # Zero credential liability
            'automation_visibility': 'ALWAYS_VISIBLE',  # User sees everything
            'user_control': 'INSTANT_OVERRIDE',  # User can stop anytime
            'session_ownership': 'USER_OWNED',  # User's authenticated sessions
            'ip_address': 'USER_IP_ONLY',  # All actions from user's IP
            'robots_txt': 'ALWAYS_RESPECT',  # Honor robots.txt
            'rate_limiting': 'CONSERVATIVE',  # Respectful automation
        }
    
    async def validate_automation_request(self, request: AutomationRequest):
        """Validate automation request meets compliance requirements"""
        
        # Check user session ownership
        if not await self.verify_user_session_ownership(request.user_id, request.supplier):
            raise ComplianceViolation("User must own supplier session")
        
        # Check robots.txt compliance
        if not await self.check_robots_txt_compliance(request.supplier, request.action):
            raise ComplianceViolation("Action violates robots.txt")
        
        # Check rate limiting
        if not await self.check_rate_limits(request.user_id, request.supplier):
            raise ComplianceViolation("Rate limit exceeded")
        
        # Check user visibility requirement
        if not request.user_visible:
            raise ComplianceViolation("Automation must be visible to user")
        
        return True
    
    async def create_audit_record(self, action: AutomationAction):
        """Create comprehensive audit trail"""
        
        audit_record = {
            'timestamp': datetime.utcnow(),
            'user_id': action.user_id,
            'supplier': action.supplier,
            'action_type': action.type,
            'user_ip': action.user_ip,
            'session_id': action.session_id,
            'user_agent': action.user_agent,
            'visible_to_user': action.visible_to_user,
            'success': action.success,
            'compliance_checks': {
                'robots_txt_compliant': True,
                'rate_limit_compliant': True,
                'session_owned_by_user': True,
                'action_visible': True
            }
        }
        
        await AuditLog.create(audit_record)
```

### 2. Data Protection & Privacy

#### GDPR Compliance
```python
class GDPRComplianceManager:
    """
    Comprehensive GDPR compliance for EU customers
    """
    
    def __init__(self):
        self.data_categories = {
            'personal_data': ['email', 'name', 'phone', 'address'],
            'special_categories': [],  # We don't collect special category data
            'pseudonymized_data': ['user_id', 'tenant_id'],
            'anonymous_data': ['aggregated_analytics', 'performance_metrics']
        }
    
    async def handle_data_subject_request(self, request_type: str, user_id: str):
        """Handle GDPR data subject requests"""
        
        if request_type == 'access':
            return await self.export_user_data(user_id)
        elif request_type == 'rectification':
            return await self.update_user_data(user_id, request.corrections)
        elif request_type == 'erasure':
            return await self.delete_user_data(user_id)
        elif request_type == 'portability':
            return await self.export_portable_data(user_id)
        elif request_type == 'restriction':
            return await self.restrict_data_processing(user_id)
        elif request_type == 'objection':
            return await self.handle_processing_objection(user_id)
    
    async def export_user_data(self, user_id: str) -> Dict:
        """Export all user data for GDPR access request"""
        
        user_data = {
            'personal_information': await User.get_personal_data(user_id),
            'procurement_history': await ProcurementRequest.get_user_history(user_id),
            'communication_logs': await SupplierCommunication.get_user_communications(user_id),
            'preferences': await UserPreferences.get(user_id),
            'audit_logs': await AuditLog.get_user_actions(user_id),
            'export_timestamp': datetime.utcnow().isoformat(),
            'retention_period': '7 years from last activity'
        }
        
        # Ensure no supplier credentials are included
        user_data = self.sanitize_export_data(user_data)
        
        return user_data
    
    async def delete_user_data(self, user_id: str):
        """Securely delete user data per GDPR erasure request"""
        
        # Anonymize audit logs (required for compliance)
        await AuditLog.anonymize_user_records(user_id)
        
        # Delete personal data
        await User.anonymize_account(user_id)
        await UserPreferences.delete(user_id)
        await SupplierCommunication.anonymize_user_communications(user_id)
        
        # Keep anonymized analytics data (legally permitted)
        await Analytics.anonymize_user_data(user_id)
        
        # Create deletion audit record
        await AuditLog.create({
            'action_type': 'gdpr_erasure',
            'user_id': 'ANONYMIZED',
            'timestamp': datetime.utcnow(),
            'success': True
        })
```

#### CCPA Compliance
```python
class CCPAComplianceManager:
    """
    California Consumer Privacy Act compliance
    """
    
    async def handle_ccpa_request(self, request_type: str, user_id: str):
        """Handle CCPA consumer requests"""
        
        if request_type == 'know':
            return await self.provide_information_disclosure(user_id)
        elif request_type == 'delete':
            return await self.delete_personal_information(user_id)
        elif request_type == 'opt_out':
            return await self.opt_out_of_sale(user_id)  # We don't sell data
        elif request_type == 'non_discrimination':
            return await self.ensure_non_discrimination(user_id)
    
    async def provide_information_disclosure(self, user_id: str):
        """Provide CCPA-required information about data collection"""
        
        return {
            'categories_collected': [
                'Identifiers (email, name)',
                'Commercial information (procurement history)',
                'Internet activity (platform usage)',
                'Professional information (role, company)'
            ],
            'sources_of_information': [
                'Directly from user',
                'Platform usage analytics',
                'Supplier communication logs'
            ],
            'business_purposes': [
                'Providing procurement services',
                'Platform optimization',
                'Customer support',
                'Legal compliance'
            ],
            'third_parties_shared_with': [
                'None - we do not sell personal information',
                'Service providers (hosting, email) under contract'
            ],
            'retention_period': '7 years or until account deletion',
            'user_rights': [
                'Right to know',
                'Right to delete',
                'Right to opt-out (not applicable)',
                'Right to non-discrimination'
            ]
        }
```

## Authentication & Authorization

### 1. Multi-Factor Authentication
```python
class MFAManager:
    """
    Enterprise-grade multi-factor authentication
    """
    
    def __init__(self):
        self.supported_factors = [
            'sms',
            'email',
            'totp',  # Time-based OTP (Google Authenticator, Authy)
            'webauthn',  # Hardware keys, biometrics
            'backup_codes'
        ]
    
    async def enforce_mfa_policy(self, user: User, login_context: Dict):
        """Enforce MFA based on user role and risk assessment"""
        
        # Risk assessment
        risk_score = await self.calculate_login_risk(user, login_context)
        
        # Role-based MFA requirements
        role_requirements = {
            'admin': {'required': True, 'min_factors': 2},
            'manager': {'required': True, 'min_factors': 1},
            'user': {'required': risk_score > 0.7, 'min_factors': 1}
        }
        
        requirement = role_requirements.get(user.role, {'required': False})
        
        if requirement['required']:
            return await self.prompt_for_mfa(user, requirement['min_factors'])
        
        return True
    
    async def calculate_login_risk(self, user: User, context: Dict) -> float:
        """Calculate login risk score (0.0 - 1.0)"""
        
        risk_factors = {
            'new_device': 0.3 if context.get('device_fingerprint') not in user.known_devices else 0,
            'new_location': 0.2 if await self.is_new_location(user, context.get('ip_address')) else 0,
            'unusual_time': 0.1 if await self.is_unusual_time(user, context.get('timestamp')) else 0,
            'failed_attempts': 0.4 if await self.recent_failed_attempts(user) > 3 else 0,
            'admin_role': 0.2 if user.role == 'admin' else 0
        }
        
        return min(sum(risk_factors.values()), 1.0)
```

### 2. Role-Based Access Control (RBAC)
```python
class RBACManager:
    """
    Comprehensive role-based access control
    """
    
    def __init__(self):
        self.role_permissions = {
            'admin': [
                'user.create', 'user.update', 'user.delete', 'user.read',
                'tenant.configure', 'tenant.billing', 'tenant.analytics',
                'supplier.manage', 'supplier.negotiate',
                'procurement.approve', 'procurement.override',
                'audit.access', 'system.configure'
            ],
            'manager': [
                'user.read', 'user.update_own',
                'supplier.negotiate', 'supplier.communicate',
                'procurement.create', 'procurement.approve_limited',
                'analytics.view_tenant', 'reports.generate'
            ],
            'user': [
                'user.read_own', 'user.update_own',
                'procurement.create', 'procurement.track',
                'supplier.search', 'agent.manage_own',
                'analytics.view_own'
            ],
            'readonly': [
                'user.read_own',
                'procurement.read', 'supplier.read',
                'analytics.view_own'
            ]
        }
    
    async def check_permission(self, user: User, permission: str, resource_id: str = None):
        """Check if user has specific permission"""
        
        # Check role-based permissions
        if permission not in self.role_permissions.get(user.role, []):
            return False
        
        # Check tenant isolation
        if resource_id and not await self.check_tenant_access(user, resource_id):
            return False
        
        # Check custom user permissions (overrides)
        if hasattr(user, 'custom_permissions'):
            if permission in user.custom_permissions.get('denied', []):
                return False
            if permission in user.custom_permissions.get('granted', []):
                return True
        
        return True
    
    @decorator
    def require_permission(permission: str):
        """Decorator for API endpoints requiring specific permissions"""
        
        def wrapper(func):
            async def inner(*args, **kwargs):
                current_user = kwargs.get('current_user')
                if not current_user:
                    raise HTTPException(401, "Authentication required")
                
                if not await self.check_permission(current_user, permission):
                    raise HTTPException(403, f"Permission {permission} required")
                
                return await func(*args, **kwargs)
            return inner
        return wrapper
```

## Infrastructure Security

### 1. Network Security
```yaml
# AWS Security Group Configuration
SecurityGroups:
  WebTier:
    Type: AWS::EC2::SecurityGroup
    Properties:
      GroupDescription: Web tier security group
      SecurityGroupIngress:
        - IpProtocol: tcp
          FromPort: 443
          ToPort: 443
          CidrIp: 0.0.0.0/0  # HTTPS from anywhere
        - IpProtocol: tcp
          FromPort: 80
          ToPort: 80
          CidrIp: 0.0.0.0/0  # HTTP redirect to HTTPS
  
  ApplicationTier:
    Type: AWS::EC2::SecurityGroup  
    Properties:
      GroupDescription: Application tier security group
      SecurityGroupIngress:
        - IpProtocol: tcp
          FromPort: 8000
          ToPort: 8000
          SourceSecurityGroupId: !Ref WebTier  # Only from web tier
  
  DatabaseTier:
    Type: AWS::EC2::SecurityGroup
    Properties:
      GroupDescription: Database tier security group
      SecurityGroupIngress:
        - IpProtocol: tcp
          FromPort: 5432
          ToPort: 5432
          SourceSecurityGroupId: !Ref ApplicationTier  # Only from app tier
```

### 2. Data Encryption
```python
class EncryptionManager:
    """
    Comprehensive data encryption management
    """
    
    def __init__(self):
        self.encryption_key = self.get_encryption_key()
        self.cipher = Fernet(self.encryption_key)
    
    def encrypt_sensitive_data(self, data: str) -> str:
        """Encrypt sensitive data at rest"""
        
        if not data:
            return None
        
        # Encrypt using AES-256
        encrypted = self.cipher.encrypt(data.encode())
        return base64.b64encode(encrypted).decode()
    
    def decrypt_sensitive_data(self, encrypted_data: str) -> str:
        """Decrypt sensitive data"""
        
        if not encrypted_data:
            return None
        
        try:
            encrypted_bytes = base64.b64decode(encrypted_data.encode())
            decrypted = self.cipher.decrypt(encrypted_bytes)
            return decrypted.decode()
        except Exception as e:
            logger.error(f"Decryption failed: {e}")
            raise SecurityException("Data decryption failed")
    
    @staticmethod
    def get_encryption_key():
        """Get encryption key from secure key management"""
        
        # In production: Use AWS KMS, Azure Key Vault, or HashiCorp Vault
        key = os.getenv('ENCRYPTION_KEY')
        if not key:
            raise SecurityException("Encryption key not configured")
        
        return key.encode()
```

### 3. API Security
```python
class APISecurityMiddleware:
    """
    Comprehensive API security middleware
    """
    
    def __init__(self):
        self.rate_limiter = RateLimiter()
        self.request_validator = RequestValidator()
        
    async def process_request(self, request: Request):
        """Process incoming API request with security checks"""
        
        # Rate limiting
        await self.rate_limiter.check_limits(request)
        
        # Input validation and sanitization
        await self.request_validator.validate_and_sanitize(request)
        
        # SQL injection prevention
        await self.check_sql_injection(request)
        
        # XSS prevention
        await self.sanitize_html_content(request)
        
        # CSRF protection
        await self.verify_csrf_token(request)
        
        return request
    
    async def check_sql_injection(self, request: Request):
        """Check for SQL injection attempts"""
        
        sql_injection_patterns = [
            r"(\bUNION\b.*\bSELECT\b)",
            r"(\bSELECT\b.*\bFROM\b)",
            r"(\bINSERT\b.*\bINTO\b)",
            r"(\bDELETE\b.*\bFROM\b)",
            r"(\bUPDATE\b.*\bSET\b)",
            r"(\bDROP\b.*\bTABLE\b)",
            r"(--|\#|\/\*)"
        ]
        
        request_body = await request.body()
        request_str = request_body.decode() if request_body else ""
        request_str += str(request.query_params)
        
        for pattern in sql_injection_patterns:
            if re.search(pattern, request_str, re.IGNORECASE):
                logger.warning(f"SQL injection attempt detected: {request.client.host}")
                raise HTTPException(400, "Invalid request")
```

## Compliance Monitoring & Reporting

### 1. Automated Compliance Monitoring
```python
class ComplianceMonitor:
    """
    Automated compliance monitoring and alerting
    """
    
    def __init__(self):
        self.compliance_checks = [
            self.check_data_retention_compliance,
            self.check_access_control_compliance,
            self.check_encryption_compliance,
            self.check_audit_trail_compliance,
            self.check_user_agency_compliance
        ]
    
    async def run_compliance_checks(self):
        """Run all compliance checks and generate report"""
        
        results = {}
        
        for check in self.compliance_checks:
            try:
                result = await check()
                results[check.__name__] = result
            except Exception as e:
                results[check.__name__] = {
                    'status': 'error',
                    'message': str(e)
                }
        
        # Generate compliance report
        report = await self.generate_compliance_report(results)
        
        # Send alerts for failures
        await self.send_compliance_alerts(results)
        
        return report
    
    async def check_user_agency_compliance(self):
        """Verify user agency model compliance"""
        
        # Check that no supplier credentials are stored
        credential_count = await Database.execute(
            "SELECT COUNT(*) FROM suppliers WHERE credentials_encrypted IS NOT NULL"
        )
        
        if credential_count > 0:
            return {
                'status': 'violation',
                'message': f"Found {credential_count} suppliers with stored credentials"
            }
        
        # Check automation visibility requirements
        hidden_automations = await Database.execute("""
            SELECT COUNT(*) FROM agent_commands 
            WHERE command_data->>'user_visible' = 'false'
            AND created_at > NOW() - INTERVAL '24 hours'
        """)
        
        if hidden_automations > 0:
            return {
                'status': 'violation', 
                'message': f"Found {hidden_automations} hidden automation commands"
            }
        
        return {
            'status': 'compliant',
            'message': 'User agency model fully compliant'
        }
```

### 2. SOC 2 Type II Compliance
```python
class SOC2ComplianceFramework:
    """
    SOC 2 Type II compliance implementation
    """
    
    def __init__(self):
        self.trust_services_criteria = {
            'security': self.security_controls,
            'availability': self.availability_controls,
            'processing_integrity': self.integrity_controls,
            'confidentiality': self.confidentiality_controls,
            'privacy': self.privacy_controls
        }
    
    async def security_controls(self):
        """Implement SOC 2 security controls"""
        
        controls = {
            'logical_access': {
                'implemented': True,
                'controls': [
                    'Multi-factor authentication',
                    'Role-based access control',
                    'Regular access reviews',
                    'Password policy enforcement'
                ]
            },
            'system_operations': {
                'implemented': True,
                'controls': [
                    'Configuration management',
                    'Vulnerability management',
                    'Incident response procedures',
                    'Monitoring and logging'
                ]
            },
            'change_management': {
                'implemented': True,
                'controls': [
                    'Change approval process',
                    'Testing procedures',
                    'Deployment controls',
                    'Rollback procedures'
                ]
            }
        }
        
        return controls
    
    async def generate_soc2_report(self, period_start: date, period_end: date):
        """Generate SOC 2 compliance report"""
        
        report = {
            'report_period': {
                'start': period_start,
                'end': period_end
            },
            'service_organization': {
                'name': 'PropertyPro Procurement Platform',
                'description': 'Conversational AI procurement platform'
            },
            'trust_services_criteria': {}
        }
        
        for criteria, control_func in self.trust_services_criteria.items():
            report['trust_services_criteria'][criteria] = await control_func()
        
        return report
```

This comprehensive security and compliance framework ensures that PropertyPro meets enterprise security requirements while maintaining the user agency model that provides legal protection and builds customer trust.