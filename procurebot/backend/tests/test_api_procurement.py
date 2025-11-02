"""Tests for procurement API router (TDD).

Test Coverage:
- Create procurement request
- List procurement requests
- Get procurement request details
- Update procurement request status
- Search products across suppliers
- Get supplier availability
"""

import pytest
from fastapi.testclient import TestClient
from unittest.mock import AsyncMock, Mock, patch
from app.main import app


@pytest.fixture
def test_client():
    """Create test client."""
    return TestClient(app)


@pytest.fixture
def mock_db_session():
    """Mock database session."""
    with patch('app.routers.procurement.get_db') as mock:
        session = Mock()
        mock.return_value = session
        yield session


class TestProcurementRouter:
    """Test suite for procurement API."""
    
    def test_create_procurement_request(self, test_client):
        """Test creating a new procurement request."""
        response = test_client.post(
            "/api/v1/procurement/requests",
            json={
                "tenant_id": "tenant-123",
                "user_id": "user-456",
                "description": "Need 5 commercial toilets",
                "items": [
                    {
                        "name": "Commercial Toilet",
                        "quantity": 5,
                        "specifications": {"type": "wall-mounted"}
                    }
                ],
                "urgency": "standard",
                "budget_max": 2500.0,
                "delivery_date": "2025-11-15T00:00:00Z"
            }
        )
        
        assert response.status_code == 201
        data = response.json()
        assert data["description"] == "Need 5 commercial toilets"
        assert data["status"] == "draft"
        assert "id" in data
    
    
    def test_list_procurement_requests(self, test_client):
        """Test listing procurement requests for a tenant."""
        response = test_client.get(
            "/api/v1/procurement/requests",
            params={"tenant_id": "tenant-123"}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert "requests" in data
        assert isinstance(data["requests"], list)
    
    
    def test_get_procurement_request(self, test_client):
        """Test getting a specific procurement request."""
        # First create one
        create_response = test_client.post(
            "/api/v1/procurement/requests",
            json={
                "tenant_id": "tenant-123",
                "user_id": "user-456",
                "description": "Test request",
                "urgency": "standard"
            }
        )
        request_id = create_response.json()["id"]
        
        # Then get it
        response = test_client.get(f"/api/v1/procurement/requests/{request_id}")
        
        assert response.status_code == 200
        data = response.json()
        assert data["id"] == request_id
        assert data["description"] == "Test request"
    
    
    def test_update_procurement_request_status(self, test_client):
        """Test updating procurement request status."""
        # Create request
        create_response = test_client.post(
            "/api/v1/procurement/requests",
            json={
                "tenant_id": "tenant-123",
                "user_id": "user-456",
                "description": "Test request",
                "urgency": "standard"
            }
        )
        request_id = create_response.json()["id"]
        
        # Update status
        response = test_client.patch(
            f"/api/v1/procurement/requests/{request_id}/status",
            json={"status": "approved", "notes": "Budget approved"}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "approved"
    
    
    def test_search_products(self, test_client):
        """Test product search across suppliers."""
        response = test_client.post(
            "/api/v1/procurement/search",
            json={
                "query": "commercial toilet",
                "suppliers": ["lowes", "grainger"],
                "max_results": 10,
                "filters": {
                    "max_price": 500.0,
                    "min_rating": 4.0
                }
            }
        )
        
        assert response.status_code == 200
        data = response.json()
        assert "results" in data
        assert isinstance(data["results"], list)
    
    
    def test_get_supplier_availability(self, test_client):
        """Test checking supplier availability."""
        response = test_client.get(
            "/api/v1/procurement/suppliers/availability",
            params={"tenant_id": "tenant-123"}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert "suppliers" in data
        assert isinstance(data["suppliers"], list)
    
    
    def test_initiate_search(self, test_client):
        """Test initiating supplier search for a request."""
        # Create request
        create_response = test_client.post(
            "/api/v1/procurement/requests",
            json={
                "tenant_id": "tenant-123",
                "user_id": "user-456",
                "description": "5 toilets",
                "urgency": "high"
            }
        )
        request_id = create_response.json()["id"]
        
        # Initiate search
        response = test_client.post(
            f"/api/v1/procurement/requests/{request_id}/search",
            json={
                "suppliers": ["lowes", "grainger", "hdsupply"],
                "agent_id": "agent-789"
            }
        )
        
        assert response.status_code == 202  # Accepted
        data = response.json()
        assert data["status"] == "search_initiated"
    
    
    def test_invalid_request_data(self, test_client):
        """Test creating request with invalid data."""
        response = test_client.post(
            "/api/v1/procurement/requests",
            json={
                "tenant_id": "tenant-123",
                # Missing required fields
                "urgency": "invalid_urgency"  # Invalid value
            }
        )
        
        assert response.status_code == 422  # Validation error
    
    
    def test_filter_requests_by_status(self, test_client):
        """Test filtering requests by status."""
        response = test_client.get(
            "/api/v1/procurement/requests",
            params={
                "tenant_id": "tenant-123",
                "status": "approved",
                "urgency": "high"
            }
        )
        
        assert response.status_code == 200
        data = response.json()
        # All returned requests should match filters
        for req in data["requests"]:
            assert req["status"] == "approved" or req["urgency"] == "high"
