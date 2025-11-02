"""Conversations API router - WebSocket-based real-time AI interaction.

This router handles:
- WebSocket connections for real-time conversations
- Message routing between user and AI
- Intent classification and entity extraction
- Conversation context management
"""

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, HTTPException, Depends
from typing import Dict, Any, Optional
import json
import uuid
from datetime import datetime

from app.services.conversational_ai import ConversationalAIService
from app.services.websocket_manager import ConnectionManager
from app.models.schemas import ProcurementIntent
from app.core.config import settings
from app.routers.agents import connected_agents, agent_websockets
try:
    from openai import AsyncOpenAI
except Exception:
    AsyncOpenAI = None
try:
    import anthropic
except Exception:
    anthropic = None

router = APIRouter(prefix="/api/v1/conversations", tags=["conversations"])

# Initialize services
openai_client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY) if AsyncOpenAI else None
anthropic_client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY) if anthropic else None

conversational_ai_service = ConversationalAIService(
    openai_client=openai_client,
    anthropic_client=anthropic_client,
    redis_client=None,
)

websocket_manager = ConnectionManager()


@router.websocket("/ws")
async def websocket_endpoint(
    websocket: WebSocket,
    user_id: str,
    tenant_id: str
):
    """WebSocket endpoint for real-time conversations.
    
    Query Parameters:
        user_id: User identifier
        tenant_id: Tenant identifier for multi-tenancy
    
    Message Format (incoming):
        {
            "type": "user_message",
            "content": "I need 5 toilets",
            "conversation_id": "conv-123"
        }
    
    Message Format (outgoing):
        {
            "type": "ai_response",
            "message": "AI response text",
            "intent": "search_products",
            "entities": {...},
            "suggested_actions": [...]
        }
    """
    # Accept the WebSocket connection first
    await websocket.accept()
    
    connection_id = await websocket_manager.connect_user(websocket, user_id, tenant_id)
    
    try:
        # Send connection confirmation
        await websocket.send_json({
            "type": "connection_established",
            "user_id": user_id,
            "tenant_id": tenant_id,
            "timestamp": datetime.utcnow().isoformat()
        })
        
        # Message loop
        while True:
            # Receive message from client
            data = await websocket.receive_json()
            
            if data.get("type") == "user_message":
                await handle_user_message(
                    websocket=websocket,
                    user_id=user_id,
                    tenant_id=tenant_id,
                    data=data
                )
            
            elif data.get("type") == "manual_automation":
                await handle_manual_automation(
                    websocket=websocket,
                    user_id=user_id,
                    data=data
                )
            
            elif data.get("type") == "ping":
                await websocket.send_json({"type": "pong"})
    
    except WebSocketDisconnect:
        await websocket_manager.disconnect(connection_id)
    
    except Exception as e:
        # Send error to client
        await websocket.send_json({
            "type": "error",
            "error": str(e),
            "timestamp": datetime.utcnow().isoformat()
        })
        await websocket_manager.disconnect(connection_id)


async def handle_user_message(
    websocket: WebSocket,
    user_id: str,
    tenant_id: str,
    data: Dict[str, Any]
):
    """Handle incoming user message.
    
    Args:
        websocket: WebSocket connection
        user_id: User identifier
        tenant_id: Tenant identifier
        data: Message data from client
    """
    try:
        content = data.get("content", "")
        conversation_id = data.get("conversation_id", str(uuid.uuid4()))
        
        # Process message with AI service
        ai_response = await conversational_ai_service.process_conversation(
            message=content,
            user_id=user_id,
            tenant_id=tenant_id,
            context={}
        )
        
        # Send AI response
        await websocket.send_json({
            "type": "ai_response",
            "message": getattr(ai_response, "response", ""),
            "intent": getattr(getattr(ai_response, "intent", None), "value", ""),
            "entities": getattr(ai_response, "entities", {}),
            "suggested_actions": getattr(ai_response, "suggestions", []),
            "actions": getattr(ai_response, "actions", []),
            "confidence": getattr(ai_response, "confidence", None),
            "conversation_id": conversation_id,
            "timestamp": datetime.utcnow().isoformat()
        })
        
        # If product search intent, trigger agent search
        if ai_response.intent == ProcurementIntent.PRODUCT_SEARCH:
            await trigger_agent_search(
                websocket=websocket,
                user_id=user_id,
                tenant_id=tenant_id,
                conversation_id=conversation_id,
                entities=getattr(ai_response, "entities", {}),
                actions=getattr(ai_response, "actions", [])
            )
        
    except Exception as e:
        # Send error to client
        await websocket.send_json({
            "type": "error",
            "error": f"Error processing message: {str(e)}",
            "timestamp": datetime.utcnow().isoformat()
        })


async def handle_manual_automation(
    websocket: WebSocket,
    user_id: str,
    data: Dict[str, Any]
):
    """Handle manual automation request (e.g., open supplier tab)."""
    try:
        supplier = data.get('supplier', '')
        
        if not supplier:
            return
        
        # Find online agents
        online_agents = [aid for aid, info in connected_agents.items() if info.get('status') == 'online']
        
        if not online_agents:
            await websocket.send_json({
                "type": "system_message",
                "message": "No agents available. Please ensure the desktop agent is running.",
                "timestamp": datetime.utcnow().isoformat()
            })
            return
        
        # Pick first available agent
        agent_id = online_agents[0]
        agent_ws = agent_websockets.get(agent_id)
        
        if not agent_ws:
            return
        
        # Send tab open request to agent
        await agent_ws.send_json({
            "type": "open_supplier_tab",
            "data": {
                "supplier": supplier
            }
        })
        
        # Notify user
        await websocket.send_json({
            "type": "system_message",
            "message": f"Opening {supplier} in new browser tab...",
            "timestamp": datetime.utcnow().isoformat()
        })
        
    except Exception as e:
        print(f"[Conversations] Error handling manual automation: {e}")


async def trigger_agent_search(
    websocket: WebSocket,
    user_id: str,
    tenant_id: str,
    conversation_id: str,
    entities: Dict[str, Any],
    actions: list
):
    """Trigger product search on connected agents."""
    try:
        # Find online agents
        online_agents = [aid for aid, info in connected_agents.items() if info.get('status') == 'online']
        
        if not online_agents:
            await websocket.send_json({
                "type": "system_message",
                "message": "No agents available. Please ensure the desktop agent is running.",
                "timestamp": datetime.utcnow().isoformat()
            })
            return
        
        # Extract search parameters
        item_name = entities.get('item_name', '')
        quantity = entities.get('quantity', 1)
        
        if not item_name:
            return
        
        # Pick first available agent
        agent_id = online_agents[0]
        agent_ws = agent_websockets.get(agent_id)
        
        if not agent_ws:
            return
        
        request_id = str(uuid.uuid4())
        
        # Send search request to agent
        await agent_ws.send_json({
            "type": "search_request",
            "data": {
                "request_id": request_id,
                "suppliers": ["lowes.com", "grainger.com", "hdsupply.com"],
                "query": item_name,
                "quantity": quantity,
                "filters": {},
                "user_id": user_id,
                "tenant_id": tenant_id,
                "conversation_id": conversation_id
            }
        })
        
        # Notify user that search is in progress
        await websocket.send_json({
            "type": "search_started",
            "message": f"Searching for '{item_name}' across multiple suppliers...",
            "request_id": request_id,
            "timestamp": datetime.utcnow().isoformat()
        })
        
    except Exception as e:
        print(f"[Conversations] Error triggering agent search: {e}")


@router.get("/{conversation_id}/history")
async def get_conversation_history(conversation_id: str):
    """Get conversation history.
    
    Args:
        conversation_id: Conversation identifier
    
    Returns:
        List of conversation turns
    """
    try:
        history = await conversational_ai_service.get_context(conversation_id)
        return {
            "conversation_id": conversation_id,
            "history": history.get("turns", []),
            "metadata": history.get("metadata", {})
        }
    except Exception as e:
        raise HTTPException(status_code=404, detail=f"Conversation not found: {str(e)}")


@router.post("/{conversation_id}/create-request")
async def create_procurement_request(
    conversation_id: str,
    request_data: Dict[str, Any]
):
    """Create procurement request from conversation.
    
    Args:
        conversation_id: Conversation identifier
        request_data: Procurement request data
    
    Returns:
        Created procurement request
    """
    try:
        # Get conversation context
        context = await conversational_ai_service.get_context(conversation_id)
        
        # Create procurement request (would save to database in production)
        procurement_request = {
            "id": str(uuid.uuid4()),
            "conversation_id": conversation_id,
            "items": request_data.get("items", []),
            "urgency": request_data.get("urgency", "standard"),
            "budget_max": request_data.get("budget_max"),
            "status": "draft",
            "created_at": datetime.utcnow().isoformat()
        }
        
        return procurement_request
        
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error creating request: {str(e)}")


@router.delete("/{conversation_id}")
async def delete_conversation(conversation_id: str):
    """Delete conversation and its context.
    
    Args:
        conversation_id: Conversation identifier
    
    Returns:
        Deletion confirmation
    """
    try:
        # Delete from Redis (in production)
        return {"message": f"Conversation {conversation_id} deleted successfully"}
    except Exception as e:
        raise HTTPException(status_code=404, detail=f"Conversation not found: {str(e)}")
