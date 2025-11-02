"""Test suite for Pydantic domain models - TDD approach.

Following TDD methodology: Tests written FIRST to define expected behavior.
"""

import pytest
from datetime import datetime
from uuid import uuid4
from pydantic import ValidationError

from app.models.schemas import (
    Tenant, TenantCreate,
    User, UserCreate, UserRole,
    ClientAgent, ClientAgentRegister, AgentStatus,
    ProcurementRequest, ProcurementRequestCreate,
    ProcurementUrgency, ProcurementStatus,
    ConversationMessage, ConversationContext,
    NLUResult, ProcurementIntent, ConversationResponse,
)


class TestTenantModels:
    """Test tenant domain models."""

    def test_tenant_create_valid(self):
        """Test creating a valid tenant."""
        tenant_data = {
            "name": "Sunset Property Management",
            "domain": "sunset.example.com",
        }
        tenant = TenantCreate(**tenant_data)
        
        assert tenant.name == "Sunset Property Management"
        assert tenant.domain == "sunset.example.com"
        assert tenant.subscription_tier.value == "starter"

    def test_tenant_create_minimal(self):
        """Test creating tenant with minimal required fields."""
        tenant = TenantCreate(name="Test Tenant")
        
        assert tenant.name == "Test Tenant"
        assert tenant.domain is None
        assert tenant.subscription_tier.value == "starter"

    def test_tenant_create_empty_name_fails(self):
        """Test that empty tenant name raises validation error."""
        with pytest.raises(ValidationError) as exc_info:
            TenantCreate(name="")
        
        errors = exc_info.value.errors()
        assert any(e["loc"] == ("name",) for e in errors)

    def test_tenant_full_model(self):
        """Test complete tenant model with all fields."""
        tenant_id = uuid4()
        now = datetime.utcnow()
        
        tenant = Tenant(
            id=tenant_id,
            name="Enterprise Tenant",
            domain="enterprise.example.com",
            subscription_tier="enterprise",
            subscription_status="active",
            settings={"feature_flags": {"ai_enabled": True}},
            billing_info={"payment_method": "invoice"},
            created_at=now,
            updated_at=now,
        )
        
        assert tenant.id == tenant_id
        assert tenant.subscription_tier == "enterprise"
        assert tenant.settings["feature_flags"]["ai_enabled"] is True


class TestUserModels:
    """Test user domain models."""

    def test_user_create_valid(self):
        """Test creating a valid user."""
        tenant_id = uuid4()
        user_data = {
            "tenant_id": tenant_id,
            "email": "john.doe@example.com",
            "first_name": "John",
            "last_name": "Doe",
        }
        user = UserCreate(**user_data)
        
        assert user.email == "john.doe@example.com"
        assert user.first_name == "John"
        assert user.role == UserRole.USER

    def test_user_email_lowercase_conversion(self):
        """Test that email is converted to lowercase."""
        user = UserCreate(
            tenant_id=uuid4(),
            email="John.Doe@EXAMPLE.COM",
            first_name="John",
            last_name="Doe",
        )
        
        assert user.email == "john.doe@example.com"

    def test_user_invalid_email_fails(self):
        """Test that invalid email format raises validation error."""
        with pytest.raises(ValidationError) as exc_info:
            UserCreate(
                tenant_id=uuid4(),
                email="not-an-email",
                first_name="John",
                last_name="Doe",
            )
        
        errors = exc_info.value.errors()
        assert any(e["loc"] == ("email",) for e in errors)

    def test_user_admin_role(self):
        """Test creating user with admin role."""
        user = UserCreate(
            tenant_id=uuid4(),
            email="admin@example.com",
            first_name="Admin",
            last_name="User",
            role=UserRole.ADMIN,
        )
        
        assert user.role == UserRole.ADMIN

    def test_user_full_model(self):
        """Test complete user model with all fields."""
        user_id = uuid4()
        tenant_id = uuid4()
        now = datetime.utcnow()
        
        user = User(
            id=user_id,
            tenant_id=tenant_id,
            email="user@example.com",
            first_name="Test",
            last_name="User",
            role=UserRole.MANAGER,
            permissions={"can_approve_orders": True},
            preferences={"preferred_suppliers": ["lowes", "grainger"]},
            last_login_at=now,
            created_at=now,
            updated_at=now,
        )
        
        assert user.id == user_id
        assert user.permissions["can_approve_orders"] is True
        assert "lowes" in user.preferences["preferred_suppliers"]


class TestClientAgentModels:
    """Test client agent domain models."""

    def test_agent_register_valid(self):
        """Test registering a valid client agent."""
        agent_data = {
            "agent_version": "1.0.0",
            "platform": "windows",
            "device_name": "John's Workstation",
            "device_fingerprint": "abc123xyz",
            "capabilities": ["browser_automation", "voice_input"],
        }
        agent = ClientAgentRegister(**agent_data)
        
        assert agent.agent_version == "1.0.0"
        assert agent.platform == "windows"
        assert "browser_automation" in agent.capabilities

    def test_agent_full_model(self):
        """Test complete agent model."""
        agent_id = uuid4()
        user_id = uuid4()
        tenant_id = uuid4()
        now = datetime.utcnow()
        
        agent = ClientAgent(
            id=agent_id,
            user_id=user_id,
            tenant_id=tenant_id,
            agent_version="1.0.0",
            platform="macos",
            device_fingerprint="unique-fingerprint",
            device_name="MacBook Pro",
            status=AgentStatus.ONLINE,
            capabilities=["browser_automation"],
            performance_metrics={"avg_response_time_ms": 250},
            last_seen_at=now,
            created_at=now,
            updated_at=now,
        )
        
        assert agent.status == AgentStatus.ONLINE
        assert agent.performance_metrics["avg_response_time_ms"] == 250


class TestProcurementModels:
    """Test procurement request domain models."""

    def test_procurement_request_create_valid(self):
        """Test creating a valid procurement request."""
        request_data = {
            "description": "50 LED light bulbs for Building A",
            "item_category": "lighting",
            "quantity": 50,
            "unit_of_measure": "units",
            "urgency": ProcurementUrgency.STANDARD,
            "budget_max": 500.0,
        }
        request = ProcurementRequestCreate(**request_data)
        
        assert request.description == "50 LED light bulbs for Building A"
        assert request.quantity == 50
        assert request.urgency == ProcurementUrgency.STANDARD

    def test_procurement_request_emergency(self):
        """Test emergency procurement request."""
        request = ProcurementRequestCreate(
            description="Water heater replacement - urgent leak",
            urgency=ProcurementUrgency.EMERGENCY,
            budget_max=5000.0,
        )
        
        assert request.urgency == ProcurementUrgency.EMERGENCY

    def test_procurement_request_invalid_quantity(self):
        """Test that negative quantity raises validation error."""
        with pytest.raises(ValidationError) as exc_info:
            ProcurementRequestCreate(
                description="Test item",
                quantity=-5,
            )
        
        errors = exc_info.value.errors()
        assert any(e["loc"] == ("quantity",) for e in errors)

    def test_procurement_request_full_model(self):
        """Test complete procurement request model."""
        request_id = uuid4()
        tenant_id = uuid4()
        user_id = uuid4()
        now = datetime.utcnow()
        
        request = ProcurementRequest(
            id=request_id,
            tenant_id=tenant_id,
            user_id=user_id,
            description="Emergency HVAC repair parts",
            item_category="hvac",
            quantity=10,
            urgency=ProcurementUrgency.URGENT,
            budget_max=2000.0,
            status=ProcurementStatus.SEARCHING,
            priority=2,
            conversation_context={"source": "chat"},
            extracted_entities={"item_name": "HVAC filters", "building": "Building B"},
            created_at=now,
            updated_at=now,
        )
        
        assert request.status == ProcurementStatus.SEARCHING
        assert request.priority == 2
        assert request.extracted_entities["building"] == "Building B"


class TestConversationModels:
    """Test conversation and AI-related models."""

    def test_conversation_message_valid(self):
        """Test creating a valid conversation message."""
        message = ConversationMessage(
            role="user",
            content="I need to order light bulbs",
            entities={"item_name": "light bulbs"},
            intent="product_search",
            confidence=0.95,
        )
        
        assert message.role == "user"
        assert message.content == "I need to order light bulbs"
        assert message.confidence == 0.95

    def test_conversation_message_invalid_role(self):
        """Test that invalid role raises validation error."""
        with pytest.raises(ValidationError) as exc_info:
            ConversationMessage(
                role="invalid_role",
                content="Test content",
            )
        
        errors = exc_info.value.errors()
        assert any(e["loc"] == ("role",) for e in errors)

    def test_conversation_context(self):
        """Test conversation context model."""
        user_id = uuid4()
        tenant_id = uuid4()
        
        context = ConversationContext(
            user_id=user_id,
            tenant_id=tenant_id,
            conversation_history=[
                ConversationMessage(role="user", content="Hello"),
                ConversationMessage(role="assistant", content="Hi there!"),
            ],
            current_item_focus="LED bulbs",
            preferences={"preferred_suppliers": ["lowes"]},
        )
        
        assert len(context.conversation_history) == 2
        assert context.current_item_focus == "LED bulbs"

    def test_nlu_result(self):
        """Test NLU result model."""
        nlu_result = NLUResult(
            intent=ProcurementIntent.PRODUCT_SEARCH,
            confidence=0.92,
            entities={"item_name": "LED bulbs", "quantity": 50},
            processed_message="i need to order 50 led bulbs",
        )
        
        assert nlu_result.intent == ProcurementIntent.PRODUCT_SEARCH
        assert nlu_result.confidence == 0.92
        assert nlu_result.entities["quantity"] == 50

    def test_conversation_response(self):
        """Test conversation response model."""
        response = ConversationResponse(
            response="I'll search for LED bulbs across your preferred suppliers.",
            intent=ProcurementIntent.PRODUCT_SEARCH,
            entities={"item_name": "LED bulbs"},
            actions=[{"type": "search", "suppliers": ["lowes", "grainger"]}],
            suggestions=["Consider bulk pricing for orders over 100 units"],
            confidence=0.95,
        )
        
        assert response.intent == ProcurementIntent.PRODUCT_SEARCH
        assert len(response.actions) == 1
        assert len(response.suggestions) == 1
        assert response.confidence == 0.95
