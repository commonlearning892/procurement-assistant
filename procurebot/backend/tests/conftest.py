"""Pytest configuration and shared fixtures for TDD."""

import pytest
import asyncio
from typing import AsyncGenerator, Generator
from unittest.mock import AsyncMock, MagicMock

# Configure asyncio event loop for testing
@pytest.fixture(scope="session")
def event_loop():
    """Create an instance of the default event loop for the test session."""
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()


@pytest.fixture
def mock_settings():
    """Mock application settings for testing."""
    from app.core.config import Settings
    
    return Settings(
        DATABASE_URL="postgresql://test:test@localhost:5432/test",
        SUPABASE_URL="https://test.supabase.co",
        SUPABASE_ANON_KEY="test-anon-key",
        SUPABASE_SERVICE_ROLE_KEY="test-service-key",
        OPENAI_API_KEY="sk-test-openai-key",
        ANTHROPIC_API_KEY="sk-ant-test-anthropic-key",
        SECRET_KEY="test-secret-key-for-testing-only",
        REDIS_URL="redis://localhost:6379/1",  # Use test database
    )


@pytest.fixture
async def mock_db_session():
    """Mock database session for testing without actual database."""
    session = AsyncMock()
    session.execute = AsyncMock()
    session.commit = AsyncMock()
    session.rollback = AsyncMock()
    session.close = AsyncMock()
    return session


@pytest.fixture
def mock_redis_client():
    """Mock Redis client for testing."""
    client = AsyncMock()
    client.get = AsyncMock(return_value=None)
    client.set = AsyncMock()
    client.setex = AsyncMock()
    client.delete = AsyncMock()
    return client


@pytest.fixture
def mock_openai_client():
    """Mock OpenAI client for testing."""
    client = AsyncMock()
    client.chat.completions.create = AsyncMock()
    return client


@pytest.fixture
def mock_anthropic_client():
    """Mock Anthropic client for testing."""
    client = AsyncMock()
    client.messages.create = AsyncMock()
    return client


@pytest.fixture
def sample_user_context():
    """Sample user context for testing conversations."""
    return {
        "user_id": "test-user-123",
        "tenant_id": "test-tenant-456",
        "properties": [
            {
                "id": "prop-1",
                "name": "Sunset Apartments",
                "primary_building_name": "Building A",
            }
        ],
        "preferences": {
            "preferred_suppliers": ["lowes", "grainger"],
            "budget_approval_threshold": 5000.0,
        },
    }


@pytest.fixture
def sample_conversation_history():
    """Sample conversation history for testing."""
    return [
        {
            "role": "user",
            "content": "I need to order 50 LED light bulbs for Building A",
            "timestamp": "2025-10-30T10:00:00Z",
            "entities": {
                "item_name": "LED light bulbs",
                "quantity": 50,
                "building": "Building A",
            },
        },
        {
            "role": "assistant",
            "content": "I'll search for LED light bulbs across your preferred suppliers.",
            "timestamp": "2025-10-30T10:00:05Z",
        },
    ]


@pytest.fixture
def sample_procurement_request():
    """Sample procurement request for testing."""
    return {
        "id": "req-123",
        "tenant_id": "test-tenant-456",
        "user_id": "test-user-123",
        "description": "LED light bulbs for Building A",
        "item_category": "lighting",
        "quantity": 50,
        "urgency": "standard",
        "budget_max": 500.0,
        "status": "searching",
    }
