"""Pydantic models for domain entities - Type-safe data structures."""

from datetime import datetime
from typing import Dict, List, Optional
from uuid import UUID
from enum import Enum
from pydantic import BaseModel, Field, validator


class SubscriptionTier(str, Enum):
    """Subscription tier options."""
    STARTER = "starter"
    PROFESSIONAL = "professional"
    ENTERPRISE = "enterprise"


class UserRole(str, Enum):
    """User role options for RBAC."""
    ADMIN = "admin"
    MANAGER = "manager"
    USER = "user"
    READONLY = "readonly"


class AgentStatus(str, Enum):
    """Client agent status."""
    ONLINE = "online"
    OFFLINE = "offline"
    ERROR = "error"
    UPDATING = "updating"


class ProcurementUrgency(str, Enum):
    """Urgency levels for procurement requests."""
    LOW = "low"
    STANDARD = "standard"
    HIGH = "high"
    URGENT = "urgent"
    EMERGENCY = "emergency"


class ProcurementStatus(str, Enum):
    """Status of procurement requests."""
    DRAFT = "draft"
    SEARCHING = "searching"
    REVIEWING = "reviewing"
    APPROVED = "approved"
    ORDERED = "ordered"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


# Domain Models

class TenantBase(BaseModel):
    """Base tenant information."""
    name: str = Field(..., min_length=1, max_length=255)
    domain: Optional[str] = Field(None, max_length=255)
    subscription_tier: SubscriptionTier = SubscriptionTier.STARTER
    subscription_status: str = "active"


class TenantCreate(TenantBase):
    """Schema for creating a new tenant."""
    pass


class Tenant(TenantBase):
    """Complete tenant model."""
    id: UUID
    settings: Dict = Field(default_factory=dict)
    billing_info: Dict = Field(default_factory=dict)
    created_at: datetime
    updated_at: datetime
    deleted_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class UserBase(BaseModel):
    """Base user information."""
    email: str = Field(..., max_length=255)
    first_name: str = Field(..., max_length=255)
    last_name: str = Field(..., max_length=255)
    role: UserRole = UserRole.USER
    
    @validator('email')
    def validate_email(cls, v):
        """Validate email format."""
        if '@' not in v or '.' not in v.split('@')[1]:
            raise ValueError('Invalid email format')
        return v.lower()


class UserCreate(UserBase):
    """Schema for creating a new user."""
    tenant_id: UUID


class User(UserBase):
    """Complete user model."""
    id: UUID
    tenant_id: UUID
    permissions: Dict = Field(default_factory=dict)
    preferences: Dict = Field(default_factory=dict)
    last_login_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ClientAgentBase(BaseModel):
    """Base client agent information."""
    agent_version: str = Field(..., max_length=50)
    platform: str = Field(..., max_length=50)
    device_name: Optional[str] = Field(None, max_length=255)


class ClientAgentRegister(ClientAgentBase):
    """Schema for registering a new agent."""
    device_fingerprint: str = Field(..., max_length=255)
    capabilities: List[str] = Field(default_factory=list)


class ClientAgent(ClientAgentBase):
    """Complete client agent model."""
    id: UUID
    user_id: UUID
    tenant_id: UUID
    device_fingerprint: str
    status: AgentStatus = AgentStatus.OFFLINE
    capabilities: List[str] = Field(default_factory=list)
    performance_metrics: Dict = Field(default_factory=dict)
    last_seen_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ProcurementRequestBase(BaseModel):
    """Base procurement request information."""
    description: str = Field(..., min_length=1)
    item_category: Optional[str] = Field(None, max_length=100)
    quantity: Optional[int] = Field(None, gt=0)
    unit_of_measure: Optional[str] = Field(None, max_length=50)
    urgency: ProcurementUrgency = ProcurementUrgency.STANDARD
    budget_max: Optional[float] = Field(None, gt=0)


class ProcurementRequestCreate(ProcurementRequestBase):
    """Schema for creating procurement request."""
    property_id: Optional[UUID] = None
    building_id: Optional[UUID] = None
    special_requirements: Optional[str] = None


class ProcurementRequest(ProcurementRequestBase):
    """Complete procurement request model."""
    id: UUID
    tenant_id: UUID
    user_id: UUID
    property_id: Optional[UUID] = None
    building_id: Optional[UUID] = None
    status: ProcurementStatus = ProcurementStatus.DRAFT
    priority: int = Field(default=5, ge=1, le=10)
    conversation_context: Dict = Field(default_factory=dict)
    extracted_entities: Dict = Field(default_factory=dict)
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ConversationMessage(BaseModel):
    """Conversation message model."""
    role: str = Field(..., pattern="^(user|assistant|system)$")
    content: str = Field(..., min_length=1)
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    entities: Dict = Field(default_factory=dict)
    intent: Optional[str] = None
    confidence: Optional[float] = Field(None, ge=0.0, le=1.0)


class ConversationContext(BaseModel):
    """Conversation context for AI processing."""
    user_id: UUID
    tenant_id: UUID
    conversation_history: List[ConversationMessage] = Field(default_factory=list)
    current_item_focus: Optional[str] = None
    current_building_focus: Optional[str] = None
    current_supplier_focus: Optional[str] = None
    active_tasks: Dict = Field(default_factory=dict)
    preferences: Dict = Field(default_factory=dict)


class ProcurementIntent(str, Enum):
    """Intent classification for procurement conversations."""
    PRODUCT_SEARCH = "product_search"
    PRICE_COMPARISON = "price_comparison"
    ORDER_TRACKING = "order_tracking"
    NEGOTIATE_PRICE = "negotiate_price"
    EMERGENCY_PROCUREMENT = "emergency_procurement"
    SUPPLIER_COMMUNICATION = "supplier_communication"
    COMPLEX_ANALYSIS = "complex_analysis"
    GENERAL_INQUIRY = "general_inquiry"


class NLUResult(BaseModel):
    """Natural Language Understanding result."""
    intent: ProcurementIntent
    confidence: float = Field(..., ge=0.0, le=1.0)
    entities: Dict = Field(default_factory=dict)
    processed_message: str
    requires_clarification: bool = False
    clarification_questions: List[str] = Field(default_factory=list)


class ConversationResponse(BaseModel):
    """Response from conversational AI."""
    response: str = Field(..., min_length=1)
    intent: ProcurementIntent
    entities: Dict = Field(default_factory=dict)
    actions: List[Dict] = Field(default_factory=list)
    suggestions: List[str] = Field(default_factory=list)
    confidence: float = Field(..., ge=0.0, le=1.0)
