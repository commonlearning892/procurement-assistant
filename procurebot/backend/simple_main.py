"""
Simplified ProcureBot Backend for Local Testing
Removes complex dependencies that cause startup issues
"""

import json
from typing import Dict, Any, Optional
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import logging
import asyncio
import os

# Configure basic logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Create FastAPI application
app = FastAPI(
    title="ProcureBot API",
    description="Conversational AI-powered procurement platform for property management",
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory storage for testing
active_connections: Dict[str, WebSocket] = {}
conversations: Dict[str, list] = {}

@app.get("/")
async def root():
    """Root endpoint - API status."""
    return {
        "service": "ProcureBot API",
        "version": "0.1.0",
        "status": "operational",
        "environment": "local_testing",
        "ai_available": {
            "openai": bool(os.getenv("OPENAI_API_KEY")),
            "claude": bool(os.getenv("CLAUDE_API_KEY"))
        }
    }

@app.get("/health")
async def health_check():
    """Health check endpoint for monitoring."""
    return {
        "status": "healthy",
        "checks": {
            "api": "ok",
            "database": "not_configured",
            "websocket": "ok",
            "ai_services": "ok" if os.getenv("OPENAI_API_KEY") else "missing_key"
        },
        "environment": "local_testing"
    }

@app.get("/api/v1/health")
async def api_health():
    """API-specific health check."""
    return {"status": "api_healthy", "version": "0.1.0"}

# Mock AI service for testing
async def mock_ai_response(message: str, user_id: str, tenant_id: str) -> Dict[str, Any]:
    """Mock AI response for testing without real API calls."""
    if "toilet" in message.lower():
        return {
            "type": "ai_response",
            "message": f"I found commercial toilets for your request. Here are options from our suppliers:\n\n🔍 Search Results:\n\nLowe's Pro:\n- American Standard Cadet 3 - $234.99\n- Kohler Highline Classic - $289.00\n- TOTO Drake II - $312.50\n\nGrainger:\n- Sloan Flushmate Pressure - $299.99\n- Zurn Z5572 ADA Compliant - $345.00\n\nHD Supply:\n- Gerber Ultra Flush - $199.99\n- Mansfield Pro-Fit 3 - $224.95\n\nWould you like me to add the best option (Gerber Ultra Flush at $199.99) to your cart?",
            "intent": "procurement_search",
            "entities": {"product": "commercial toilets", "quantity": 5, "location": "Building A"},
            "timestamp": "2025-10-30T15:41:18Z"
        }
    elif "hvac" in message.lower():
        return {
            "type": "ai_response", 
            "message": "I found industrial HVAC filters. Let me search our suppliers for the best options and pricing.",
            "intent": "procurement_search",
            "entities": {"product": "HVAC filters", "type": "industrial"},
            "timestamp": "2025-10-30T15:41:18Z"
        }
    else:
        return {
            "type": "ai_response",
            "message": f"Thanks for your message: '{message}'. I'm here to help with procurement requests. Try asking about specific products like 'toilets', 'HVAC filters', or 'plumbing supplies'.",
            "intent": "general_inquiry",
            "timestamp": "2025-10-30T15:41:18Z"
        }

@app.websocket("/api/v1/conversations/ws")
async def websocket_endpoint(websocket: WebSocket, user_id: str = None, tenant_id: str = None):
    """WebSocket endpoint for real-time AI conversation."""
    
    # Accept connection
    await websocket.accept()
    
    # Generate user/tenant IDs if not provided
    if not user_id:
        user_id = f"user_{hash(str(websocket)) % 10000}"
    if not tenant_id:
        tenant_id = f"tenant_{hash(str(websocket)) % 1000}"
    
    connection_id = f"{user_id}_{tenant_id}"
    active_connections[connection_id] = websocket
    
    logger.info(f"WebSocket connected: {connection_id}")
    
    # Send welcome message
    await websocket.send_json({
        "type": "connection_established",
        "user_id": user_id,
        "tenant_id": tenant_id,
        "message": "Connected to ProcureBot. How can I help you today?"
    })
    
    try:
        while True:
            # Receive message from client
            data = await websocket.receive_json()
            
            # Store conversation
            if connection_id not in conversations:
                conversations[connection_id] = []
            
            conversations[connection_id].append({
                "user_message": data.get("content", ""),
                "timestamp": "2025-10-30T15:41:18Z"
            })
            
            # Generate AI response
            ai_response = await mock_ai_response(
                data.get("content", ""), 
                user_id, 
                tenant_id
            )
            
            # Send AI response
            await websocket.send_json(ai_response)
            
    except WebSocketDisconnect:
        logger.info(f"WebSocket disconnected: {connection_id}")
        if connection_id in active_connections:
            del active_connections[connection_id]
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        try:
            await websocket.send_json({
                "type": "error",
                "error": "Connection lost. Please refresh and try again."
            })
        except:
            pass
        if connection_id in active_connections:
            del active_connections[connection_id]

@app.websocket("/api/v1/agents/ws")
async def websocket_agents_endpoint(websocket: WebSocket):
    """WebSocket endpoint for client agent communication."""
    await websocket.accept()
    logger.info("Client agent connected")
    
    try:
        while True:
            data = await websocket.receive_json()
            logger.info(f"Agent message: {data}")
            
            # Echo back for testing
            await websocket.send_json({
                "type": "agent_response",
                "message": "Agent received: " + str(data),
                "timestamp": "2025-10-30T15:41:18Z"
            })
            
    except WebSocketDisconnect:
        logger.info("Client agent disconnected")
    except Exception as e:
        logger.error(f"Agent WebSocket error: {e}")

if __name__ == "__main__":
    import uvicorn
    logger.info("Starting ProcureBot Backend on http://localhost:8000")
    uvicorn.run(app, host="0.0.0.0", port=8000)
