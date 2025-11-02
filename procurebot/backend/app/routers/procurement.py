"""Procurement API router - Managing procurement requests and supplier searches.

This router handles:
- Creating and managing procurement requests
- Product search across multiple suppliers
- Supplier availability checking
- Request status management
"""

from fastapi import APIRouter, HTTPException, Query
from typing import List, Optional, Dict, Any
from datetime import datetime
import uuid

from app.models.schemas import ProcurementRequest
from app.core.config import settings

router = APIRouter(prefix="/api/v1/procurement", tags=["procurement"])

# In-memory storage for MVP (would use database in production)
procurement_requests_store: Dict[str, Dict[str, Any]] = {}


@router.post("/requests", status_code=201)
async def create_procurement_request(request_data: Dict[str, Any]):
    """Create a new procurement request.
    
    Args:
        request_data: Procurement request data
    
    Returns:
        Created procurement request with ID
    """
    # Generate ID
    request_id = str(uuid.uuid4())
    
    # Create request
    procurement_request = {
        "id": request_id,
        "tenant_id": request_data.get("tenant_id"),
        "user_id": request_data.get("user_id"),
        "description": request_data.get("description"),
        "items": request_data.get("items", []),
        "urgency": request_data.get("urgency", "standard"),
        "budget_max": request_data.get("budget_max"),
        "delivery_date": request_data.get("delivery_date"),
        "status": "draft",
        "approval_status": "pending",
        "created_at": datetime.utcnow().isoformat(),
        "updated_at": datetime.utcnow().isoformat()
    }
    
    # Store request
    procurement_requests_store[request_id] = procurement_request
    
    return procurement_request


@router.get("/requests")
async def list_procurement_requests(
    tenant_id: str = Query(..., description="Tenant ID"),
    status: Optional[str] = Query(None, description="Filter by status"),
    urgency: Optional[str] = Query(None, description="Filter by urgency"),
    limit: int = Query(100, description="Maximum results")
):
    """List procurement requests for a tenant.
    
    Args:
        tenant_id: Tenant identifier
        status: Optional status filter
        urgency: Optional urgency filter
        limit: Maximum number of results
    
    Returns:
        List of procurement requests
    """
    requests = []
    
    for request_id, request in procurement_requests_store.items():
        # Filter by tenant
        if request.get("tenant_id") != tenant_id:
            continue
        
        # Apply filters
        if status and request.get("status") != status:
            if not (urgency and request.get("urgency") == urgency):
                continue
        
        requests.append(request)
        
        if len(requests) >= limit:
            break
    
    return {"requests": requests, "total": len(requests)}


@router.get("/requests/{request_id}")
async def get_procurement_request(request_id: str):
    """Get a specific procurement request.
    
    Args:
        request_id: Procurement request identifier
    
    Returns:
        Procurement request details
    """
    if request_id not in procurement_requests_store:
        raise HTTPException(status_code=404, detail="Request not found")
    
    return procurement_requests_store[request_id]


@router.patch("/requests/{request_id}/status")
async def update_procurement_request_status(
    request_id: str,
    status_data: Dict[str, Any]
):
    """Update procurement request status.
    
    Args:
        request_id: Procurement request identifier
        status_data: Status update data
    
    Returns:
        Updated procurement request
    """
    if request_id not in procurement_requests_store:
        raise HTTPException(status_code=404, detail="Request not found")
    
    request = procurement_requests_store[request_id]
    
    # Update status
    if "status" in status_data:
        request["status"] = status_data["status"]
    
    if "approval_status" in status_data:
        request["approval_status"] = status_data["approval_status"]
    
    if "notes" in status_data:
        request["notes"] = status_data["notes"]
    
    request["updated_at"] = datetime.utcnow().isoformat()
    
    return request


@router.post("/search")
async def search_products(search_data: Dict[str, Any]):
    """Search products across multiple suppliers.
    
    Args:
        search_data: Search query and filters
    
    Returns:
        Search results from multiple suppliers
    """
    query = search_data.get("query", "")
    suppliers = search_data.get("suppliers", ["lowes", "grainger", "hdsupply"])
    max_results = search_data.get("max_results", 10)
    filters = search_data.get("filters", {})
    
    # Mock search results (would integrate with client agent in production)
    results = [
        {
            "id": str(uuid.uuid4()),
            "name": f"{query} - Product 1",
            "supplier": suppliers[0] if suppliers else "lowes",
            "price": 299.99,
            "availability": "in_stock",
            "rating": 4.5,
            "url": "https://example.com/product1"
        },
        {
            "id": str(uuid.uuid4()),
            "name": f"{query} - Product 2",
            "supplier": suppliers[1] if len(suppliers) > 1 else "grainger",
            "price": 349.99,
            "availability": "in_stock",
            "rating": 4.8,
            "url": "https://example.com/product2"
        }
    ]
    
    # Apply price filter
    if "max_price" in filters:
        results = [r for r in results if r["price"] <= filters["max_price"]]
    
    # Apply rating filter
    if "min_rating" in filters:
        results = [r for r in results if r["rating"] >= filters["min_rating"]]
    
    return {
        "query": query,
        "results": results[:max_results],
        "total_results": len(results),
        "suppliers_searched": suppliers
    }


@router.get("/suppliers/availability")
async def get_supplier_availability(tenant_id: str = Query(..., description="Tenant ID")):
    """Get supplier availability status.
    
    Args:
        tenant_id: Tenant identifier
    
    Returns:
        List of suppliers with availability status
    """
    # Mock supplier availability (would check agent sessions in production)
    suppliers = [
        {
            "name": "Lowe's Pro",
            "domain": "lowes.com",
            "status": "available",
            "session_health": 0.95,
            "last_check": datetime.utcnow().isoformat()
        },
        {
            "name": "Grainger",
            "domain": "grainger.com",
            "status": "available",
            "session_health": 0.92,
            "last_check": datetime.utcnow().isoformat()
        },
        {
            "name": "HD Supply",
            "domain": "hdsupply.com",
            "status": "available",
            "session_health": 0.88,
            "last_check": datetime.utcnow().isoformat()
        }
    ]
    
    return {"suppliers": suppliers, "tenant_id": tenant_id}


@router.post("/requests/{request_id}/search", status_code=202)
async def initiate_search(request_id: str, search_params: Dict[str, Any]):
    """Initiate supplier search for a procurement request.
    
    Args:
        request_id: Procurement request identifier
        search_params: Search parameters including suppliers and agent_id
    
    Returns:
        Search initiation confirmation
    """
    if request_id not in procurement_requests_store:
        raise HTTPException(status_code=404, detail="Request not found")
    
    request = procurement_requests_store[request_id]
    
    # Update request status
    request["status"] = "searching"
    request["search_initiated_at"] = datetime.utcnow().isoformat()
    request["suppliers_searched"] = search_params.get("suppliers", [])
    request["updated_at"] = datetime.utcnow().isoformat()
    
    # In production, this would:
    # 1. Send message to client agent via WebSocket
    # 2. Client agent executes Playwright automation
    # 3. Results sent back to backend
    # 4. Results stored and user notified
    
    return {
        "request_id": request_id,
        "status": "search_initiated",
        "suppliers": search_params.get("suppliers", []),
        "agent_id": search_params.get("agent_id"),
        "estimated_completion": "2-5 minutes"
    }
