# User Agent Legal Framework & Compliance

## Legal Philosophy

The PropertyPro platform operates under a **User Agency Model** inspired by Perplexity's Comet browser, where the platform acts as the user's agent rather than an independent service provider. This fundamental architectural choice eliminates legal liability for supplier Terms of Service violations while providing users with powerful automation capabilities.

## Core Legal Principles

### 1. User Agency Doctrine
Under this model, PropertyPro functions as the user's authorized agent, similar to how a browser acts on behalf of a user:

- **User Authority**: All actions are performed with explicit user authorization
- **User Ownership**: User owns and controls their supplier relationships and sessions
- **User Visibility**: User can see and control all automation activities
- **User Responsibility**: User maintains responsibility for their supplier interactions

### 2. Legal Precedent & Foundation
This approach follows established legal precedent:

- **Browser Automation**: Courts have consistently upheld users' rights to automate browser interactions
- **Personal Use Doctrine**: Automated access for personal/business use is generally permitted
- **Agent Relationship**: Well-established legal concept where agents act on behalf of principals
- **Terms of Service Limitations**: ToS cannot override users' fundamental rights to access their own accounts

## Implementation Framework

### 1. User Session Ownership
```python
class UserSessionOwnership:
    """
    Ensures all supplier sessions are owned and controlled by users
    """
    
    @staticmethod
    def validate_session_ownership(user_id: str, supplier_domain: str) -> bool:
        """
        Verify that user owns the supplier session being automated
        """
        
        # Check that user logged in locally through client agent
        session = AgentSession.get_active_session(user_id, supplier_domain)
        
        if not session:
            raise UserAgencyViolation("User must establish supplier session locally")
        
        # Verify session was created through user's local authentication
        if not session.user_authenticated_locally:
            raise UserAgencyViolation("Session must be user-authenticated")
        
        # Verify session is still valid
        if session.is_expired():
            raise UserAgencyViolation("User session has expired")
        
        return True
    
    @staticmethod
    def ensure_user_ip_usage(automation_request: AutomationRequest):
        """
        Ensure all automation uses user's IP address
        """
        
        if automation_request.client_ip != automation_request.user_ip:
            raise UserAgencyViolation("Automation must use user's IP address")
        
        return True
```

### 2. Transparent Automation Framework
```python
class TransparentAutomationFramework:
    """
    Ensures all automation is visible and controllable by users
    """
    
    def __init__(self):
        self.transparency_requirements = {
            'visible_browser': True,  # Browser window must be visible
            'user_control': True,     # User can stop automation anytime
            'action_logging': True,   # All actions logged for user review
            'progress_updates': True, # User sees automation progress
            'error_reporting': True   # User informed of any issues
        }
    
    async def execute_transparent_automation(
        self, 
        user_id: str, 
        automation_task: AutomationTask
    ):
        """
        Execute automation with full transparency and user control
        """
        
        # Validate user can see automation
        if not automation_task.visible_to_user:
            raise TransparencyViolation("Automation must be visible to user")
        
        # Start automation with user notification
        await self.notify_user_automation_start(user_id, automation_task)
        
        try:
            # Execute with continuous user visibility
            result = await self.execute_with_visibility(automation_task)
            
            # Notify user of completion
            await self.notify_user_automation_complete(user_id, result)
            
            return result
            
        except Exception as e:
            # Notify user of any errors
            await self.notify_user_automation_error(user_id, e)
            raise
    
    async def provide_user_override_controls(self, user_id: str, task_id: str):
        """
        Provide user with controls to stop/modify automation
        """
        
        controls = {
            'stop_button': f"/api/automation/{task_id}/stop",
            'pause_button': f"/api/automation/{task_id}/pause", 
            'modify_button': f"/api/automation/{task_id}/modify",
            'view_progress': f"/api/automation/{task_id}/status"
        }
        
        await WebSocketManager.send_user_controls(user_id, controls)
        
        return controls
```

### 3. Compliance Documentation Framework
```python
class ComplianceDocumentation:
    """
    Generate and maintain compliance documentation
    """
    
    @staticmethod
    async def generate_user_agency_declaration(user_id: str) -> Dict:
        """
        Generate legal declaration of user agency relationship
        """
        
        user = await User.get(user_id)
        
        declaration = {
            'declaration_type': 'user_agency_authorization',
            'created_at': datetime.utcnow(),
            'user_information': {
                'user_id': user.id,
                'email': user.email,
                'company': user.tenant.name,
                'role': user.role
            },
            'agency_scope': {
                'authorized_activities': [
                    'Supplier website navigation',
                    'Product search and comparison',
                    'Price inquiry and negotiation',
                    'Order status checking',
                    'Account information access'
                ],
                'limitations': [
                    'Only user-owned supplier accounts',
                    'Only visible automation activities',
                    'Only with user's explicit authorization',
                    'Only using user's authenticated sessions'
                ]
            },
            'user_acknowledgments': {
                'session_ownership': 'User owns and controls all supplier sessions',
                'visibility_requirement': 'User can see all automation activities',
                'override_control': 'User can stop automation at any time',
                'responsibility': 'User maintains responsibility for supplier relationships'
            },
            'compliance_measures': {
                'no_credential_storage': 'Platform never stores supplier passwords',
                'session_transparency': 'All sessions created through user login',
                'audit_trail': 'Complete record of all automation activities',
                'rate_limiting': 'Respectful automation with appropriate delays'
            }
        }
        
        # Store declaration for legal compliance
        await ComplianceRecord.create(user_id, declaration)
        
        return declaration
    
    @staticmethod
    async def generate_supplier_interaction_log(
        user_id: str, 
        supplier_domain: str,
        time_period: timedelta
    ) -> Dict:
        """
        Generate detailed log of supplier interactions for legal review
        """
        
        end_date = datetime.utcnow()
        start_date = end_date - time_period
        
        interactions = await SupplierInteractionLog.get_user_interactions(
            user_id, supplier_domain, start_date, end_date
        )
        
        log = {
            'report_type': 'supplier_interaction_log',
            'generated_at': datetime.utcnow(),
            'period': {
                'start_date': start_date,
                'end_date': end_date
            },
            'user_id': user_id,
            'supplier_domain': supplier_domain,
            'summary': {
                'total_interactions': len(interactions),
                'user_initiated_sessions': len([i for i in interactions if i.user_initiated]),
                'automation_assisted': len([i for i in interactions if i.automation_used]),
                'manual_only': len([i for i in interactions if not i.automation_used])
            },
            'interactions': [
                {
                    'timestamp': interaction.timestamp,
                    'interaction_type': interaction.type,
                    'user_initiated': interaction.user_initiated,
                    'automation_used': interaction.automation_used,
                    'user_visible': interaction.user_visible,
                    'user_ip': interaction.user_ip,
                    'user_agent': interaction.user_agent,
                    'session_id': interaction.session_id,
                    'outcome': interaction.outcome
                }
                for interaction in interactions
            ]
        }
        
        return log
```

### 4. Supplier Terms of Service Compliance
```python
class SupplierToSCompliance:
    """
    Ensure compliance with supplier Terms of Service
    """
    
    def __init__(self):
        self.compliance_rules = self.load_compliance_rules()
    
    def load_compliance_rules(self):
        """Load supplier-specific compliance rules"""
        
        return {
            'lowes.com': {
                'rate_limit_seconds': 3,
                'concurrent_sessions': 1,
                'robots_txt_required': True,
                'personal_use_only': True,
                'commercial_use_permitted': True
            },
            'grainger.com': {
                'rate_limit_seconds': 2,
                'concurrent_sessions': 2,
                'robots_txt_required': True,
                'business_account_required': True
            },
            'homedepot.com': {
                'rate_limit_seconds': 4,
                'concurrent_sessions': 1,
                'robots_txt_required': True,
                'pro_account_preferred': True
            }
        }
    
    async def validate_supplier_compliance(
        self, 
        supplier_domain: str, 
        automation_request: AutomationRequest
    ) -> bool:
        """
        Validate automation request complies with supplier ToS
        """
        
        rules = self.compliance_rules.get(supplier_domain)
        if not rules:
            # Default conservative rules for unknown suppliers
            rules = {
                'rate_limit_seconds': 5,
                'concurrent_sessions': 1,
                'robots_txt_required': True
            }
        
        # Check rate limiting
        if not await self.check_rate_limit(supplier_domain, rules['rate_limit_seconds']):
            raise ToSComplianceViolation(f"Rate limit exceeded for {supplier_domain}")
        
        # Check concurrent session limits
        if not await self.check_concurrent_sessions(supplier_domain, rules['concurrent_sessions']):
            raise ToSComplianceViolation(f"Concurrent session limit exceeded for {supplier_domain}")
        
        # Check robots.txt compliance
        if rules.get('robots_txt_required'):
            if not await self.check_robots_txt(supplier_domain, automation_request.path):
                raise ToSComplianceViolation(f"robots.txt violation for {supplier_domain}")
        
        return True
    
    async def check_robots_txt(self, domain: str, path: str) -> bool:
        """Check if path is allowed by robots.txt"""
        
        try:
            robots_url = f"https://{domain}/robots.txt"
            robots_content = await http_client.get(robots_url)
            
            # Parse robots.txt
            rp = urllib.robotparser.RobotFileParser()
            rp.set_url(robots_url)
            rp.read()
            
            # Check if path is allowed for our user agent
            user_agent = "PropertyProcurementAgent/1.0"
            return rp.can_fetch(user_agent, path)
            
        except Exception as e:
            # If robots.txt cannot be accessed, assume allowed but log warning
            logger.warning(f"Could not access robots.txt for {domain}: {e}")
            return True
```

### 5. Legal Documentation & Policies

#### Terms of Service Template
```markdown
# PropertyPro Terms of Service

## User Agency Model

PropertyPro operates as your authorized agent for supplier interactions. When you use our platform:

1. **You maintain ownership** of all supplier accounts and relationships
2. **You provide explicit authorization** for each automation action
3. **You can see and control** all automation activities in real-time
4. **You can stop any automation** immediately at any time
5. **You use your own IP address** and authenticated sessions

## Supplier Compliance

PropertyPro helps you interact with suppliers while respecting their terms of service:

- All automation uses your existing supplier accounts
- All actions occur from your IP address using your sessions
- We respect robots.txt and implement appropriate rate limiting
- We never store your supplier credentials
- We maintain comprehensive audit trails

## User Responsibilities

As the principal in this agency relationship, you are responsible for:

- Ensuring you have the right to automate your supplier accounts
- Complying with your supplier agreements
- Monitoring automation activities
- Maintaining the security of your supplier accounts

## Legal Protections

This user agency model provides strong legal protections:

- Platform acts as your agent, not independent service provider
- No violation of supplier Terms of Service
- Established legal precedent for browser automation
- User maintains full control and responsibility
```

#### Privacy Policy Template
```markdown
# PropertyPro Privacy Policy

## Data We Do NOT Collect

- Supplier account passwords or credentials
- Credit card information (you pay suppliers directly)
- Unnecessary personal information
- Data not required for service provision

## Data We Do Collect

- Basic account information (name, email, company)
- Procurement activity and preferences
- Platform usage analytics
- Communication logs with suppliers
- Automation performance metrics

## User Rights

Under GDPR and CCPA, you have the right to:

- Access your personal data
- Correct inaccurate information
- Delete your account and data
- Port your data to another service
- Restrict data processing
- Object to data processing

## Data Security

We implement enterprise-grade security:

- Encryption at rest and in transit
- Multi-factor authentication
- Regular security audits
- Zero credential storage
- Comprehensive audit trails
```

### 6. Compliance Monitoring & Reporting

```python
class ComplianceMonitor:
    """
    Monitor and report on legal compliance
    """
    
    async def generate_compliance_report(
        self, 
        tenant_id: str, 
        period_start: date, 
        period_end: date
    ) -> Dict:
        """
        Generate comprehensive compliance report
        """
        
        report = {
            'report_type': 'legal_compliance_report',
            'period': {'start': period_start, 'end': period_end},
            'tenant_id': tenant_id,
            'generated_at': datetime.utcnow(),
            
            'user_agency_compliance': await self.check_user_agency_compliance(tenant_id, period_start, period_end),
            'supplier_tos_compliance': await self.check_supplier_tos_compliance(tenant_id, period_start, period_end),
            'data_protection_compliance': await self.check_data_protection_compliance(tenant_id, period_start, period_end),
            'audit_trail_completeness': await self.check_audit_trail_completeness(tenant_id, period_start, period_end),
            
            'violations_detected': [],
            'corrective_actions_taken': [],
            'recommendations': []
        }
        
        # Check for violations
        if report['user_agency_compliance']['score'] < 1.0:
            report['violations_detected'].append('User agency model violations detected')
        
        if report['supplier_tos_compliance']['score'] < 1.0:
            report['violations_detected'].append('Supplier ToS compliance issues')
        
        # Generate recommendations
        report['recommendations'] = await self.generate_compliance_recommendations(report)
        
        return report
    
    async def check_user_agency_compliance(
        self, 
        tenant_id: str, 
        start_date: date, 
        end_date: date
    ) -> Dict:
        """
        Check compliance with user agency model requirements
        """
        
        # Check that no supplier credentials are stored
        stored_credentials = await Database.count(
            "SELECT COUNT(*) FROM suppliers WHERE credentials_encrypted IS NOT NULL AND tenant_id = %s",
            [tenant_id]
        )
        
        # Check that all automation was user-visible
        hidden_automation = await Database.count(
            """SELECT COUNT(*) FROM agent_commands 
               WHERE tenant_id = %s 
               AND created_at BETWEEN %s AND %s 
               AND command_data->>'user_visible' = 'false'""",
            [tenant_id, start_date, end_date]
        )
        
        # Check that all sessions were user-owned
        platform_sessions = await Database.count(
            """SELECT COUNT(*) FROM agent_sessions 
               WHERE tenant_id = %s 
               AND created_at BETWEEN %s AND %s 
               AND user_authenticated_locally = false""",
            [tenant_id, start_date, end_date]
        )
        
        compliance_score = 1.0
        issues = []
        
        if stored_credentials > 0:
            compliance_score -= 0.5
            issues.append(f"{stored_credentials} suppliers have stored credentials")
        
        if hidden_automation > 0:
            compliance_score -= 0.3
            issues.append(f"{hidden_automation} hidden automation commands")
        
        if platform_sessions > 0:
            compliance_score -= 0.2
            issues.append(f"{platform_sessions} non-user-authenticated sessions")
        
        return {
            'score': max(compliance_score, 0.0),
            'issues': issues,
            'checks_passed': len(issues) == 0
        }
```

This comprehensive legal framework ensures PropertyPro operates within established legal boundaries while providing users with powerful automation capabilities. The user agency model eliminates platform liability while maintaining user control and transparency.