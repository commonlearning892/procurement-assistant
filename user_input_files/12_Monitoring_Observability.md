# Monitoring & Observability Strategy

## Overview
This document outlines a comprehensive monitoring and observability strategy for the PropertyPro platform, designed to provide real-time visibility into system health, user experience, business metrics, and client agent performance.

## Observability Philosophy

### Comet-Inspired Monitoring Principles
1. **Real-Time Visibility**: Instant awareness of system and business health
2. **User Experience Focus**: Monitor what users actually experience
3. **Proactive Intelligence**: Predict and prevent issues before they impact users
4. **Business Context**: Technical metrics tied to business outcomes
5. **Actionable Insights**: Every metric should enable a specific action

## Monitoring Architecture

### 1. Application Performance Monitoring (APM)

```python
# Sentry Integration for Error Tracking
import sentry_sdk
from sentry_sdk.integrations.fastapi import FastApiIntegration
from sentry_sdk.integrations.sqlalchemy import SqlalchemyIntegration
from sentry_sdk.integrations.redis import RedisIntegration

# Initialize Sentry with comprehensive tracking
sentry_sdk.init(
    dsn="https://your-sentry-dsn@sentry.io/project-id",
    traces_sample_rate=0.1,  # 10% of transactions for performance monitoring
    profiles_sample_rate=0.1,  # 10% for profiling
    integrations=[
        FastApiIntegration(auto_enabling_integrations=False),
        SqlalchemyIntegration(),
        RedisIntegration(),
    ],
    environment=settings.ENVIRONMENT,
    before_send=filter_sensitive_data,
    before_send_transaction=add_business_context,
)

def filter_sensitive_data(event, hint):
    """Filter sensitive data from Sentry reports"""
    
    # Remove PII and sensitive information
    if 'user' in event:
        event['user'].pop('email', None)
        event['user'].pop('ip_address', None)
    
    # Remove supplier credentials (shouldn't exist anyway)
    if 'extra' in event:
        event['extra'].pop('password', None)
        event['extra'].pop('credentials', None)
    
    return event

def add_business_context(event, hint):
    """Add business context to performance transactions"""
    
    event['contexts'] = event.get('contexts', {})
    event['contexts']['business'] = {
        'feature': event.get('transaction', '').split('.')[-1],
        'user_tier': event.get('user', {}).get('subscription_tier'),
        'tenant_size': event.get('user', {}).get('property_count'),
    }
    
    return event

# Custom performance monitoring decorator
def monitor_performance(operation_name: str):
    """Decorator for monitoring critical operations"""
    
    def decorator(func):
        async def wrapper(*args, **kwargs):
            with sentry_sdk.start_transaction(op=operation_name, name=func.__name__):
                start_time = time.time()
                
                try:
                    result = await func(*args, **kwargs)
                    
                    # Record success metrics
                    await record_operation_success(operation_name, time.time() - start_time)
                    
                    return result
                    
                except Exception as e:
                    # Record failure metrics
                    await record_operation_failure(operation_name, str(e))
                    sentry_sdk.capture_exception(e)
                    raise
        
        return wrapper
    return decorator

# Usage example
@monitor_performance("procurement_search")
async def search_products_across_suppliers(request: ProcurementRequest):
    """Monitor multi-supplier product searches"""
    # Implementation here
    pass
```

### 2. Business Metrics & KPIs

```python
class BusinessMetricsCollector:
    """
    Collect and track business-critical metrics
    """
    
    def __init__(self):
        self.metrics_client = PrometheusClient()
        
        # Business KPI counters
        self.procurement_requests_total = Counter(
            'procurement_requests_total',
            'Total procurement requests processed',
            ['tenant_id', 'urgency', 'status']
        )
        
        self.cost_savings_total = Counter(
            'cost_savings_total',
            'Total cost savings achieved',
            ['tenant_id', 'savings_type']
        )
        
        self.supplier_automation_success = Counter(
            'supplier_automation_success_total',
            'Supplier automation success rate',
            ['supplier_domain', 'automation_type', 'success']
        )
        
        self.negotiation_outcomes = Counter(
            'negotiation_outcomes_total',
            'Supplier negotiation outcomes',
            ['supplier_domain', 'outcome', 'savings_tier']
        )
        
        # Performance gauges
        self.active_agents = Gauge(
            'active_client_agents',
            'Number of active client agents',
            ['tenant_id']
        )
        
        self.conversation_response_time = Histogram(
            'conversation_response_time_seconds',
            'AI conversation response time',
            ['ai_model', 'complexity']
        )
    
    async def track_procurement_request(self, request: ProcurementRequest):
        """Track procurement request metrics"""
        
        self.procurement_requests_total.labels(
            tenant_id=request.tenant_id,
            urgency=request.urgency,
            status=request.status
        ).inc()
        
        # Track request value distribution
        if request.budget_max:
            await self.track_budget_distribution(request.tenant_id, request.budget_max)
    
    async def track_cost_savings(self, tenant_id: str, savings_amount: float, savings_type: str):
        """Track cost savings achievements"""
        
        self.cost_savings_total.labels(
            tenant_id=tenant_id,
            savings_type=savings_type
        ).inc(savings_amount)
        
        # Calculate cumulative savings for the tenant
        await self.update_tenant_savings_total(tenant_id, savings_amount)
    
    async def track_supplier_automation(
        self, 
        supplier_domain: str, 
        automation_type: str, 
        success: bool,
        execution_time: float
    ):
        """Track supplier automation performance"""
        
        self.supplier_automation_success.labels(
            supplier_domain=supplier_domain,
            automation_type=automation_type,
            success=str(success).lower()
        ).inc()
        
        # Track automation speed
        await self.track_automation_speed(supplier_domain, automation_type, execution_time)
    
    async def track_negotiation_outcome(
        self,
        supplier_domain: str,
        outcome: str,
        savings_amount: float
    ):
        """Track supplier negotiation outcomes"""
        
        # Categorize savings tiers
        if savings_amount == 0:
            savings_tier = 'no_savings'
        elif savings_amount < 50:
            savings_tier = 'small'
        elif savings_amount < 200:
            savings_tier = 'medium'
        else:
            savings_tier = 'large'
        
        self.negotiation_outcomes.labels(
            supplier_domain=supplier_domain,
            outcome=outcome,
            savings_tier=savings_tier
        ).inc()
```

### 3. Client Agent Monitoring

```python
class ClientAgentMonitoringService:
    """
    Comprehensive monitoring for client agents
    """
    
    def __init__(self):
        self.agent_metrics = AgentMetricsCollector()
        self.alerting_service = AlertingService()
    
    async def monitor_agent_health(self, agent_id: str):
        """Continuously monitor client agent health"""
        
        agent = await ClientAgent.get(agent_id)
        
        health_metrics = {
            'connectivity': await self.check_agent_connectivity(agent_id),
            'performance': await self.check_agent_performance(agent_id),
            'automation_success': await self.check_automation_success(agent_id),
            'resource_usage': await self.check_resource_usage(agent_id),
            'error_rate': await self.check_error_rate(agent_id)
        }
        
        # Calculate overall health score
        health_score = await self.calculate_health_score(health_metrics)
        
        # Update agent health in database
        await agent.update_health_metrics(health_metrics, health_score)
        
        # Send alerts if health is degraded
        if health_score < 0.7:
            await self.alerting_service.send_agent_health_alert(agent_id, health_metrics)
        
        return health_metrics
    
    async def check_agent_connectivity(self, agent_id: str) -> Dict:
        """Check agent connectivity and WebSocket health"""
        
        connection_manager = WebSocketConnectionManager()
        
        # Check if agent is connected
        is_connected = await connection_manager.is_agent_connected(agent_id)
        
        # Check last heartbeat
        last_heartbeat = await connection_manager.get_last_heartbeat(agent_id)
        heartbeat_age = datetime.utcnow() - last_heartbeat if last_heartbeat else None
        
        # Check WebSocket latency
        latency = await connection_manager.measure_latency(agent_id) if is_connected else None
        
        return {
            'is_connected': is_connected,
            'last_heartbeat': last_heartbeat,
            'heartbeat_age_seconds': heartbeat_age.total_seconds() if heartbeat_age else None,
            'websocket_latency_ms': latency
        }
    
    async def check_agent_performance(self, agent_id: str) -> Dict:
        """Check agent automation performance metrics"""
        
        # Get recent automation performance
        recent_automations = await AgentCommand.get_recent_for_agent(
            agent_id, 
            hours=24
        )
        
        if not recent_automations:
            return {'insufficient_data': True}
        
        # Calculate performance metrics
        total_commands = len(recent_automations)
        successful_commands = len([cmd for cmd in recent_automations if cmd.status == 'completed'])
        failed_commands = len([cmd for cmd in recent_automations if cmd.status == 'failed'])
        
        # Calculate average execution time
        execution_times = [
            cmd.execution_time for cmd in recent_automations 
            if cmd.execution_time is not None
        ]
        avg_execution_time = sum(execution_times) / len(execution_times) if execution_times else 0
        
        return {
            'success_rate': successful_commands / total_commands if total_commands > 0 else 0,
            'total_commands_24h': total_commands,
            'failed_commands_24h': failed_commands,
            'avg_execution_time_seconds': avg_execution_time,
            'commands_per_hour': total_commands / 24
        }
    
    async def check_automation_success(self, agent_id: str) -> Dict:
        """Check supplier-specific automation success rates"""
        
        supplier_performance = {}
        
        # Get automation results by supplier
        results = await Database.execute("""
            SELECT 
                supplier_domain,
                COUNT(*) as total_attempts,
                SUM(CASE WHEN success = true THEN 1 ELSE 0 END) as successful_attempts,
                AVG(execution_time) as avg_execution_time
            FROM agent_automation_logs
            WHERE agent_id = :agent_id
            AND created_at > NOW() - INTERVAL '7 days'
            GROUP BY supplier_domain
        """, {'agent_id': agent_id})
        
        for row in results:
            supplier_performance[row.supplier_domain] = {
                'success_rate': row.successful_attempts / row.total_attempts,
                'total_attempts': row.total_attempts,
                'avg_execution_time': row.avg_execution_time
            }
        
        return supplier_performance
```

### 4. Infrastructure Monitoring

```python
# Prometheus metrics configuration
from prometheus_client import Counter, Histogram, Gauge, start_http_server

class InfrastructureMetrics:
    """
    Infrastructure and system metrics collection
    """
    
    def __init__(self):
        # HTTP request metrics
        self.http_requests_total = Counter(
            'http_requests_total',
            'Total HTTP requests',
            ['method', 'endpoint', 'status_code', 'tenant_tier']
        )
        
        self.http_request_duration = Histogram(
            'http_request_duration_seconds',
            'HTTP request duration',
            ['method', 'endpoint'],
            buckets=[0.1, 0.25, 0.5, 1.0, 2.5, 5.0, 10.0]
        )
        
        # Database metrics
        self.db_connections_active = Gauge(
            'db_connections_active',
            'Active database connections'
        )
        
        self.db_query_duration = Histogram(
            'db_query_duration_seconds',
            'Database query duration',
            ['query_type'],
            buckets=[0.01, 0.05, 0.1, 0.25, 0.5, 1.0, 2.5]
        )
        
        # WebSocket metrics
        self.websocket_connections_active = Gauge(
            'websocket_connections_active',
            'Active WebSocket connections',
            ['connection_type']
        )
        
        self.websocket_messages_total = Counter(
            'websocket_messages_total',
            'Total WebSocket messages',
            ['direction', 'message_type']
        )
        
        # AI service metrics
        self.ai_requests_total = Counter(
            'ai_requests_total',
            'Total AI service requests',
            ['provider', 'model', 'success']
        )
        
        self.ai_token_usage = Counter(
            'ai_token_usage_total',
            'Total AI tokens used',
            ['provider', 'model', 'token_type']
        )
        
        # Business process metrics
        self.procurement_pipeline_duration = Histogram(
            'procurement_pipeline_duration_seconds',
            'End-to-end procurement pipeline duration',
            ['complexity_tier'],
            buckets=[30, 60, 120, 300, 600, 1200, 3600]
        )

# FastAPI middleware for automatic metrics collection
from fastapi import Request
import time

async def metrics_middleware(request: Request, call_next):
    """Middleware to collect HTTP request metrics"""
    
    start_time = time.time()
    
    # Get user context for tenant tier
    user_context = getattr(request.state, 'user', None)
    tenant_tier = user_context.tenant.subscription_tier if user_context else 'unknown'
    
    response = await call_next(request)
    
    # Record metrics
    duration = time.time() - start_time
    
    infrastructure_metrics.http_requests_total.labels(
        method=request.method,
        endpoint=request.url.path,
        status_code=response.status_code,
        tenant_tier=tenant_tier
    ).inc()
    
    infrastructure_metrics.http_request_duration.labels(
        method=request.method,
        endpoint=request.url.path
    ).observe(duration)
    
    return response
```

### 5. Alerting & Incident Response

```python
class AlertingService:
    """
    Intelligent alerting and incident response
    """
    
    def __init__(self):
        self.alert_channels = {
            'slack': SlackAlertChannel(),
            'email': EmailAlertChannel(),
            'pagerduty': PagerDutyAlertChannel(),
            'sms': SMSAlertChannel()
        }
        
        self.alert_rules = self.load_alert_rules()
    
    def load_alert_rules(self):
        """Define intelligent alerting rules"""
        
        return [
            # Critical system alerts
            {
                'name': 'high_error_rate',
                'condition': 'error_rate > 0.05',  # 5% error rate
                'severity': 'critical',
                'channels': ['slack', 'pagerduty'],
                'cooldown': timedelta(minutes=5)
            },
            
            # Business impact alerts
            {
                'name': 'procurement_pipeline_slow',
                'condition': 'avg_procurement_time > 300',  # 5 minutes
                'severity': 'warning', 
                'channels': ['slack'],
                'cooldown': timedelta(minutes=15)
            },
            
            # Client agent alerts
            {
                'name': 'agent_health_degraded',
                'condition': 'agent_health_score < 0.7',
                'severity': 'warning',
                'channels': ['slack', 'email'],
                'cooldown': timedelta(minutes=30)
            },
            
            # Security alerts
            {
                'name': 'compliance_violation',
                'condition': 'compliance_violation_detected',
                'severity': 'critical',
                'channels': ['slack', 'pagerduty', 'email'],
                'cooldown': timedelta(minutes=1)
            },
            
            # Business KPI alerts
            {
                'name': 'cost_savings_decline',
                'condition': 'weekly_savings_trend < -0.1',  # 10% decline
                'severity': 'warning',
                'channels': ['slack', 'email'],
                'cooldown': timedelta(hours=24)
            }
        ]
    
    async def evaluate_alert_conditions(self):
        """Continuously evaluate alert conditions"""
        
        for rule in self.alert_rules:
            try:
                # Check if condition is met
                condition_met = await self.evaluate_condition(rule['condition'])
                
                if condition_met:
                    # Check cooldown period
                    if await self.is_in_cooldown(rule['name']):
                        continue
                    
                    # Send alert
                    await self.send_alert(rule)
                    
                    # Set cooldown
                    await self.set_cooldown(rule['name'], rule['cooldown'])
                    
            except Exception as e:
                logger.error(f"Alert evaluation failed for {rule['name']}: {e}")
    
    async def send_alert(self, rule: Dict):
        """Send alert through configured channels"""
        
        alert_data = await self.gather_alert_context(rule)
        
        for channel_name in rule['channels']:
            channel = self.alert_channels.get(channel_name)
            if channel:
                try:
                    await channel.send_alert(
                        name=rule['name'],
                        severity=rule['severity'],
                        data=alert_data
                    )
                except Exception as e:
                    logger.error(f"Failed to send alert via {channel_name}: {e}")
    
    async def gather_alert_context(self, rule: Dict) -> Dict:
        """Gather relevant context for alert"""
        
        context = {
            'timestamp': datetime.utcnow(),
            'rule_name': rule['name'],
            'severity': rule['severity'],
            'system_status': await self.get_system_status(),
            'recent_metrics': await self.get_recent_metrics(),
            'affected_tenants': await self.get_affected_tenants(rule),
            'suggested_actions': await self.get_suggested_actions(rule)
        }
        
        return context
```

### 6. Dashboard Configuration

```python
# Grafana Dashboard Configuration (Python-generated)
class GrafanaDashboardGenerator:
    """
    Generate Grafana dashboards for different audiences
    """
    
    def __init__(self):
        self.grafana_client = GrafanaAPIClient()
    
    async def create_executive_dashboard(self):
        """Create executive-level business metrics dashboard"""
        
        dashboard = {
            'title': 'PropertyPro Executive Dashboard',
            'panels': [
                {
                    'title': 'Monthly Recurring Revenue',
                    'type': 'stat',
                    'targets': [{'expr': 'sum(monthly_recurring_revenue)'}]
                },
                {
                    'title': 'Customer Cost Savings',
                    'type': 'stat', 
                    'targets': [{'expr': 'sum(total_cost_savings_monthly)'}]
                },
                {
                    'title': 'Active Customers',
                    'type': 'stat',
                    'targets': [{'expr': 'count(distinct(tenant_id))'}]
                },
                {
                    'title': 'Procurement Volume Trend',
                    'type': 'graph',
                    'targets': [{'expr': 'sum(rate(procurement_requests_total[1d]))'}]
                },
                {
                    'title': 'Customer Satisfaction (NPS)',
                    'type': 'stat',
                    'targets': [{'expr': 'avg(customer_nps_score)'}]
                }
            ]
        }
        
        await self.grafana_client.create_dashboard(dashboard)
    
    async def create_operations_dashboard(self):
        """Create operations team dashboard"""
        
        dashboard = {
            'title': 'PropertyPro Operations Dashboard',
            'panels': [
                {
                    'title': 'System Health Overview',
                    'type': 'stat',
                    'targets': [{'expr': 'avg(system_health_score)'}]
                },
                {
                    'title': 'API Response Times',
                    'type': 'graph',
                    'targets': [{'expr': 'histogram_quantile(0.95, http_request_duration_seconds_bucket)'}]
                },
                {
                    'title': 'Error Rate',
                    'type': 'graph',
                    'targets': [{'expr': 'rate(http_requests_total{status_code=~"5.."}[5m])'}]
                },
                {
                    'title': 'Active Client Agents',
                    'type': 'stat',
                    'targets': [{'expr': 'sum(active_client_agents)'}]
                },
                {
                    'title': 'Database Performance',
                    'type': 'graph',
                    'targets': [{'expr': 'histogram_quantile(0.95, db_query_duration_seconds_bucket)'}]
                }
            ]
        }
        
        await self.grafana_client.create_dashboard(dashboard)
```

### 7. Custom Monitoring for PropertyPro

```python
class PropertyProCustomMetrics:
    """
    Custom metrics specific to PropertyPro business logic
    """
    
    async def track_supplier_relationship_health(self, tenant_id: str):
        """Track health of supplier relationships"""
        
        relationships = await SupplierRelationship.get_for_tenant(tenant_id)
        
        for relationship in relationships:
            # Calculate relationship health score
            health_factors = {
                'negotiation_success_rate': relationship.negotiation_success_rate,
                'delivery_reliability': relationship.on_time_delivery_rate,
                'price_competitiveness': relationship.price_competitiveness_score,
                'communication_responsiveness': relationship.response_time_score,
                'order_accuracy': relationship.order_accuracy_rate
            }
            
            health_score = sum(health_factors.values()) / len(health_factors)
            
            # Record metric
            supplier_relationship_health.labels(
                tenant_id=tenant_id,
                supplier_domain=relationship.supplier.domain
            ).set(health_score)
    
    async def track_procurement_efficiency(self, tenant_id: str):
        """Track procurement process efficiency"""
        
        # Get recent procurement requests
        recent_requests = await ProcurementRequest.get_recent(tenant_id, days=30)
        
        if not recent_requests:
            return
        
        # Calculate efficiency metrics
        total_time = sum([req.total_processing_time for req in recent_requests])
        avg_processing_time = total_time / len(recent_requests)
        
        automation_rate = len([req for req in recent_requests if req.automated]) / len(recent_requests)
        
        cost_reduction_rate = sum([req.cost_savings for req in recent_requests]) / sum([req.total_cost for req in recent_requests])
        
        # Record metrics
        procurement_efficiency_time.labels(tenant_id=tenant_id).set(avg_processing_time)
        procurement_automation_rate.labels(tenant_id=tenant_id).set(automation_rate)
        procurement_cost_reduction_rate.labels(tenant_id=tenant_id).set(cost_reduction_rate)
```

This comprehensive monitoring and observability strategy provides real-time visibility into all aspects of the PropertyPro platform, from technical performance to business outcomes, enabling proactive management and continuous optimization.