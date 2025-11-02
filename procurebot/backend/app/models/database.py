"""SQLAlchemy database models with zero credential storage architecture.

CRITICAL: This schema implements zero supplier credential storage.
All supplier authentication occurs locally on user's machine via client agent.
"""

from sqlalchemy import (
    Column, String, Boolean, Integer, Float, DateTime, Text,
    ForeignKey, Enum as SQLEnum, JSON, CheckConstraint, Index, UniqueConstraint
)
from sqlalchemy.dialects.postgresql import UUID as PGUUID, INET, JSONB
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import uuid
import enum


Base = declarative_base()


# Enums
class SubscriptionTier(str, enum.Enum):
    STARTER = "starter"
    PROFESSIONAL = "professional"
    ENTERPRISE = "enterprise"


class UserRole(str, enum.Enum):
    ADMIN = "admin"
    MANAGER = "manager"
    USER = "user"
    READONLY = "readonly"


class AgentStatus(str, enum.Enum):
    ONLINE = "online"
    OFFLINE = "offline"
    ERROR = "error"
    UPDATING = "updating"


class ProcurementStatus(str, enum.Enum):
    DRAFT = "draft"
    SEARCHING = "searching"
    REVIEWING = "reviewing"
    APPROVED = "approved"
    ORDERED = "ordered"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


# Database Models

class Tenant(Base):
    """Tenant table for multi-tenant SaaS architecture."""
    __tablename__ = "tenants"

    id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    domain = Column(String(255), unique=True)
    subscription_tier = Column(
        SQLEnum(SubscriptionTier),
        nullable=False,
        default=SubscriptionTier.STARTER
    )
    subscription_status = Column(String(50), nullable=False, default="active")
    settings = Column(JSONB, nullable=False, default=dict)
    billing_info = Column(JSONB, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
    deleted_at = Column(DateTime(timezone=True))

    # Relationships
    users = relationship("User", back_populates="tenant", cascade="all, delete-orphan")
    agents = relationship("ClientAgent", back_populates="tenant", cascade="all, delete-orphan")
    procurement_requests = relationship("ProcurementRequest", back_populates="tenant")

    # Indexes
    __table_args__ = (
        Index('idx_tenants_domain', 'domain'),
        Index('idx_tenants_subscription', 'subscription_tier', 'subscription_status'),
    )


class User(Base):
    """User table with RBAC support."""
    __tablename__ = "users"

    id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    tenant_id = Column(PGUUID(as_uuid=True), ForeignKey('tenants.id', ondelete='CASCADE'), nullable=False)
    email = Column(String(255), nullable=False)
    first_name = Column(String(255), nullable=False)
    last_name = Column(String(255), nullable=False)
    role = Column(SQLEnum(UserRole), nullable=False, default=UserRole.USER)
    permissions = Column(JSONB, nullable=False, default=dict)
    preferences = Column(JSONB, nullable=False, default=dict)
    auth_provider = Column(String(50), nullable=False, default="email")
    auth_provider_id = Column(String(255))
    last_login_at = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
    deleted_at = Column(DateTime(timezone=True))

    # Relationships
    tenant = relationship("Tenant", back_populates="users")
    agents = relationship("ClientAgent", back_populates="user")
    procurement_requests = relationship("ProcurementRequest", back_populates="user")

    # Constraints and indexes
    __table_args__ = (
        UniqueConstraint('tenant_id', 'email', name='users_tenant_email_unique'),
        Index('idx_users_tenant', 'tenant_id'),
        Index('idx_users_email', 'email'),
        Index('idx_users_auth_provider', 'auth_provider', 'auth_provider_id'),
    )


class ClientAgent(Base):
    """Client agent registration and management - NO CREDENTIALS STORED."""
    __tablename__ = "client_agents"

    id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(PGUUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    tenant_id = Column(PGUUID(as_uuid=True), ForeignKey('tenants.id', ondelete='CASCADE'), nullable=False)
    agent_version = Column(String(50), nullable=False)
    platform = Column(String(50), nullable=False)
    device_fingerprint = Column(String(255), unique=True, nullable=False)
    device_name = Column(String(255))
    last_seen_at = Column(DateTime(timezone=True))
    status = Column(SQLEnum(AgentStatus), nullable=False, default=AgentStatus.OFFLINE)
    capabilities = Column(JSONB, nullable=False, default=list)
    performance_metrics = Column(JSONB, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    user = relationship("User", back_populates="agents")
    tenant = relationship("Tenant", back_populates="agents")
    agent_sessions = relationship("AgentSession", back_populates="agent")

    # Indexes
    __table_args__ = (
        Index('idx_agents_user', 'user_id'),
        Index('idx_agents_tenant', 'tenant_id'),
        Index('idx_agents_status', 'status', 'last_seen_at'),
    )


class AgentSession(Base):
    """Agent session tracking - NO CREDENTIALS STORED."""
    __tablename__ = "agent_sessions"

    id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    agent_id = Column(PGUUID(as_uuid=True), ForeignKey('client_agents.id', ondelete='CASCADE'), nullable=False)
    supplier_domain = Column(String(255), nullable=False)
    session_status = Column(String(50), nullable=False, default="unknown")
    last_login_check = Column(DateTime(timezone=True))
    session_health_score = Column(Float, nullable=False, default=1.0)
    automation_success_rate = Column(Float, nullable=False, default=1.0)
    notes = Column(Text)  # For tracking issues, NO credentials
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
    expires_at = Column(DateTime(timezone=True))

    # Relationships
    agent = relationship("ClientAgent", back_populates="agent_sessions")

    # Constraints and indexes
    __table_args__ = (
        UniqueConstraint('agent_id', 'supplier_domain', name='unique_agent_supplier'),
        Index('idx_agent_sessions_supplier', 'supplier_domain', 'session_status'),
        Index('idx_agent_sessions_health', 'session_health_score', 'last_login_check'),
        CheckConstraint(
            "session_status IN ('active', 'expired', 'unknown', 'blocked', 'error')",
            name="valid_session_status"
        ),
    )


class ProcurementRequest(Base):
    """Procurement requests from conversations."""
    __tablename__ = "procurement_requests"

    id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    tenant_id = Column(PGUUID(as_uuid=True), ForeignKey('tenants.id', ondelete='CASCADE'), nullable=False)
    user_id = Column(PGUUID(as_uuid=True), ForeignKey('users.id'), nullable=False)
    property_id = Column(PGUUID(as_uuid=True))  # Reference to property
    building_id = Column(PGUUID(as_uuid=True))  # Reference to building
    
    # Request details
    description = Column(Text, nullable=False)
    item_category = Column(String(100))
    quantity = Column(Integer)
    unit_of_measure = Column(String(50))
    urgency = Column(String(50), nullable=False, default="standard")
    budget_max = Column(Float)
    delivery_date = Column(DateTime(timezone=True))
    special_requirements = Column(Text)
    
    # AI context
    conversation_context = Column(JSONB, nullable=False, default=dict)
    extracted_entities = Column(JSONB, nullable=False, default=dict)
    
    # Status and workflow
    status = Column(SQLEnum(ProcurementStatus), nullable=False, default=ProcurementStatus.DRAFT)
    priority = Column(Integer, nullable=False, default=5)
    approval_status = Column(String(50), nullable=False, default="pending")
    approved_by = Column(PGUUID(as_uuid=True), ForeignKey('users.id'))
    approved_at = Column(DateTime(timezone=True))
    
    # Automation tracking
    search_initiated_at = Column(DateTime(timezone=True))
    search_completed_at = Column(DateTime(timezone=True))
    suppliers_searched = Column(JSONB, nullable=False, default=list)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    tenant = relationship("Tenant", back_populates="procurement_requests")
    user = relationship("User", back_populates="procurement_requests", foreign_keys=[user_id])

    # Constraints and indexes
    __table_args__ = (
        Index('idx_procurement_tenant', 'tenant_id'),
        Index('idx_procurement_user', 'user_id'),
        Index('idx_procurement_status', 'status', 'urgency'),
        Index('idx_procurement_approval', 'approval_status', 'budget_max'),
        CheckConstraint(
            "urgency IN ('low', 'standard', 'high', 'urgent', 'emergency')",
            name="valid_urgency"
        ),
        CheckConstraint(
            "approval_status IN ('pending', 'approved', 'rejected', 'not_required')",
            name="valid_approval_status"
        ),
        CheckConstraint(
            "quantity IS NULL OR quantity > 0",
            name="positive_quantity"
        ),
        CheckConstraint(
            "budget_max IS NULL OR budget_max > 0",
            name="positive_budget"
        ),
    )


class AuditLog(Base):
    """Comprehensive audit log for compliance."""
    __tablename__ = "audit_logs"

    id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    tenant_id = Column(PGUUID(as_uuid=True), ForeignKey('tenants.id'))
    user_id = Column(PGUUID(as_uuid=True), ForeignKey('users.id'))
    agent_id = Column(PGUUID(as_uuid=True), ForeignKey('client_agents.id'))
    
    # Action details
    action_type = Column(String(100), nullable=False)
    resource_type = Column(String(100), nullable=False)
    resource_id = Column(PGUUID(as_uuid=True))
    
    # Request details
    http_method = Column(String(10))
    endpoint = Column(String(500))
    user_agent = Column(Text)
    ip_address = Column(INET)
    
    # Data changes
    old_values = Column(JSONB)
    new_values = Column(JSONB)
    
    # Context
    session_id = Column(String(255))
    request_id = Column(String(255))
    correlation_id = Column(String(255))
    
    # Results
    status_code = Column(Integer)
    success = Column(Boolean)
    error_message = Column(Text)
    
    # Timing
    request_timestamp = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    response_time_ms = Column(Integer)
    
    # Compliance flags
    contains_pii = Column(Boolean, nullable=False, default=False)
    retention_period_days = Column(Integer, nullable=False, default=2555)  # 7 years

    # Indexes
    __table_args__ = (
        Index('idx_audit_tenant', 'tenant_id'),
        Index('idx_audit_user', 'user_id'),
        Index('idx_audit_timestamp', 'request_timestamp'),
        Index('idx_audit_action', 'action_type', 'resource_type'),
        Index('idx_audit_compliance', 'contains_pii', 'retention_period_days'),
        CheckConstraint(
            "action_type IN ('create', 'read', 'update', 'delete', 'authenticate', 'authorize', 'search', 'negotiate', 'order')",
            name="valid_action_type"
        ),
    )
