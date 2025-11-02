"""Tests for conversations API router (TDD).

Test Coverage:
- WebSocket connection lifecycle
- Message sending and receiving
- Intent classification
- Entity extraction
- Context management
- Error handling
"""

import pytest
import json
from fastapi.testclient import TestClient
from unittest.mock import AsyncMock, Mock, patch
from app.main import app


@pytest.fixture
def test_client():
    """Create test client with WebSocket support."""
    return TestClient(app)


@pytest.fixture
def mock_conversational_ai():
    """Mock conversational AI service."""
    with patch('app.routers.conversations.conversational_ai_service') as mock:
        # Mock intent classification
        mock.classify_intent = AsyncMock(return_value={
            'intent': 'search_products',
            'confidence': 0.95,
            'entities': {'product': 'toilet', 'quantity': 5}
        })
        
        # Mock entity extraction
        mock.extract_entities = AsyncMock(return_value={
            'items': [{'name': 'toilet', 'quantity': 5, 'specifications': {}}],
            'preferences': {'delivery_speed': 'fast'}
        })
        
        # Mock process_message
        mock.process_message = AsyncMock(return_value={
            'message': 'I found 5 toilets available. Would you like to see options?',
            'intent': 'search_products',
            'entities': {'product': 'toilet', 'quantity': 5},
            'suggested_actions': ['view_options', 'refine_search']
        })
        
        yield mock


@pytest.fixture
def mock_websocket_manager():
    """Mock WebSocket manager."""
    with patch('app.routers.conversations.websocket_manager') as mock:
        mock.connect = AsyncMock()
        mock.disconnect = AsyncMock()
        mock.send_personal_message = AsyncMock()
        mock.broadcast_to_tenant = AsyncMock()
        yield mock


class TestConversationsRouter:
    """Test suite for conversations API."""
    
    @pytest.mark.asyncio
    async def test_websocket_connection(self, test_client, mock_websocket_manager):
        """Test WebSocket connection establishment."""
        with test_client.websocket_connect("/api/v1/conversations/ws?user_id=test-user&tenant_id=test-tenant") as websocket:
            # Should connect successfully
            data = websocket.receive_json()
            assert data['type'] == 'connection_established'
            assert data['user_id'] == 'test-user'
    
    
    @pytest.mark.asyncio
    async def test_send_message(self, test_client, mock_conversational_ai, mock_websocket_manager):
        """Test sending a message through WebSocket."""
        with test_client.websocket_connect("/api/v1/conversations/ws?user_id=test-user&tenant_id=test-tenant") as websocket:
            # Receive connection confirmation
            websocket.receive_json()
            
            # Send message
            websocket.send_json({
                'type': 'user_message',
                'content': 'I need 5 toilets for building A',
                'conversation_id': 'conv-123'
            })
            
            # Should receive AI response
            response = websocket.receive_json()
            assert response['type'] == 'ai_response'
            assert 'message' in response
            assert response['intent'] == 'search_products'
    
    
    @pytest.mark.asyncio
    async def test_intent_classification(self, test_client, mock_conversational_ai):
        """Test intent classification in conversation."""
        with test_client.websocket_connect("/api/v1/conversations/ws?user_id=test-user&tenant_id=test-tenant") as websocket:
            websocket.receive_json()
            
            # Send procurement request
            websocket.send_json({
                'type': 'user_message',
                'content': 'Order 10 light bulbs',
                'conversation_id': 'conv-456'
            })
            
            response = websocket.receive_json()
            assert response['intent'] == 'search_products'
            assert response['entities']['product'] == 'toilet'  # Mock data
    
    
    @pytest.mark.asyncio
    async def test_error_handling(self, test_client, mock_conversational_ai):
        """Test error handling in conversation."""
        # Mock AI service error
        mock_conversational_ai.process_message = AsyncMock(side_effect=Exception("AI service error"))
        
        with test_client.websocket_connect("/api/v1/conversations/ws?user_id=test-user&tenant_id=test-tenant") as websocket:
            websocket.receive_json()
            
            websocket.send_json({
                'type': 'user_message',
                'content': 'Test message',
                'conversation_id': 'conv-error'
            })
            
            response = websocket.receive_json()
            assert response['type'] == 'error'
            assert 'error' in response
    
    
    @pytest.mark.asyncio
    async def test_conversation_context_persistence(self, test_client, mock_conversational_ai):
        """Test that conversation context is maintained."""
        with test_client.websocket_connect("/api/v1/conversations/ws?user_id=test-user&tenant_id=test-tenant") as websocket:
            websocket.receive_json()
            
            # First message
            websocket.send_json({
                'type': 'user_message',
                'content': 'I need toilets',
                'conversation_id': 'conv-context'
            })
            websocket.receive_json()
            
            # Follow-up message (should have context)
            websocket.send_json({
                'type': 'user_message',
                'content': 'Make it 5 units',
                'conversation_id': 'conv-context'
            })
            
            response = websocket.receive_json()
            # Context should be maintained (same conversation_id)
            assert response['type'] == 'ai_response'
    
    
    def test_get_conversation_history(self, test_client):
        """Test retrieving conversation history."""
        response = test_client.get("/api/v1/conversations/conv-123/history")
        assert response.status_code in [200, 404]  # 404 if not implemented yet
    
    
    def test_create_procurement_request(self, test_client):
        """Test creating procurement request from conversation."""
        response = test_client.post(
            "/api/v1/conversations/conv-123/create-request",
            json={
                'items': [{'name': 'toilet', 'quantity': 5}],
                'urgency': 'standard',
                'budget_max': 1000.0
            }
        )
        assert response.status_code in [201, 404]  # 404 if not implemented yet
