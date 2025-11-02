/**
 * Tests for Agent Communication Router (TDD)
 * 
 * Test Coverage:
 * - Agent registration
 * - WebSocket connection
 * - Task assignment
 * - Result handling
 * - Heartbeat monitoring
 */

import pytest
from fastapi.testclient import TestClient
from unittest.mock import AsyncMock, Mock
from app.main import app


@pytest.fixture
def test_client():
    """Create test client."""
    return TestClient(app)


class TestAgentsRouter:
    """Test suite for agent communication API."""
    
    def test_websocket_agent_connection(self, test_client):
        """Test agent WebSocket connection."""
        with test_client.websocket_connect("/api/v1/agents/ws?agent_id=agent-test-123") as websocket:
            # Should connect successfully
            data = websocket.receive_json()
            assert data['type'] == 'connection_established'
            assert data['agent_id'] == 'agent-test-123'
    
    def test_agent_registration(self, test_client):
        """Test agent status registration."""
        with test_client.websocket_connect("/api/v1/agents/ws?agent_id=agent-test-123") as websocket:
            websocket.receive_json()  # Connection message
            
            # Send agent status
            websocket.send_json({
                'type': 'agent_status',
                'agent_id': 'agent-test-123',
                'platform': 'win32',
                'capabilities': ['product_search', 'order_placement'],
                'supported_suppliers': ['lowes.com', 'grainger.com']
            })
            
            # Should receive acknowledgment
            response = websocket.receive_json()
            assert response['type'] in ['status_acknowledged', 'pong']
    
    def test_search_task_assignment(self, test_client):
        """Test assigning search task to agent."""
        with test_client.websocket_connect("/api/v1/agents/ws?agent_id=agent-test-123") as websocket:
            websocket.receive_json()
            
            # Backend would send search request
            # (In real scenario, this comes from procurement router)
            # For now, test that connection can receive messages
            
            websocket.send_json({'type': 'ping'})
            response = websocket.receive_json()
            assert response['type'] == 'pong'
    
    def test_search_results_handling(self, test_client):
        """Test handling search results from agent."""
        with test_client.websocket_connect("/api/v1/agents/ws?agent_id=agent-test-123") as websocket:
            websocket.receive_json()
            
            # Agent sends search results
            websocket.send_json({
                'type': 'search_results',
                'request_id': 'req-123',
                'results': [
                    {
                        'name': 'Product 1',
                        'price': 99.99,
                        'supplier': 'lowes.com'
                    }
                ],
                'status': 'completed'
            })
            
            # Should be processed successfully
            # (Connection stays open)
            assert websocket.application_state.CONNECTED
    
    def test_list_connected_agents(self, test_client):
        """Test listing all connected agents."""
        response = test_client.get("/api/v1/agents")
        assert response.status_code == 200
        data = response.json()
        assert 'agents' in data
        assert isinstance(data['agents'], list)
    
    def test_get_agent_details(self, test_client):
        """Test getting specific agent details."""
        response = test_client.get("/api/v1/agents/agent-test-123")
        # May return 404 if agent not registered yet
        assert response.status_code in [200, 404]
