"""
Agents API Router - Client agent communication

Handles:
- WebSocket connections from Electron desktop agents
- Task assignment (search, order placement)
- Result collection
- Agent status monitoring
"""

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, HTTPException
from typing import Dict, Any, List
import json
from datetime import datetime
import asyncio
from app.services.websocket_manager import connection_manager

router = APIRouter(prefix="/api/v1/agents", tags=["agents"])

# In-memory storage for connected agents
connected_agents: Dict[str, Dict[str, Any]] = {}
agent_websockets: Dict[str, WebSocket] = {}


@router.websocket("/ws")
async def agent_websocket(websocket: WebSocket, agent_id: str):
    """WebSocket endpoint for client agent communication.
    
    Query Parameters:
        agent_id: Unique agent identifier
    
    Message Types:
        - agent_status: Agent registration and capabilities
        - search_results: Product search results
        - order_result: Order placement results
        - session_status: Supplier session status
        - ping/pong: Heartbeat
    """
    await websocket.accept()
    
    # Register agent
    agent_websockets[agent_id] = websocket
    connected_agents[agent_id] = {
        'agent_id': agent_id,
        'connected_at': datetime.utcnow().isoformat(),
        'last_heartbeat': datetime.utcnow().isoformat(),
        'status': 'online'
    }
    
    # Send connection confirmation
    await websocket.send_json({
        'type': 'connection_established',
        'agent_id': agent_id,
        'timestamp': datetime.utcnow().isoformat()
    })
    
    print(f"[Agents] Agent {agent_id} connected")
    
    try:
        while True:
            # Receive message from agent
            data = await websocket.receive_json()
            
            # Update last heartbeat
            if agent_id in connected_agents:
                connected_agents[agent_id]['last_heartbeat'] = datetime.utcnow().isoformat()
            
            # Handle different message types
            await handle_agent_message(websocket, agent_id, data)
    
    except WebSocketDisconnect:
        # Agent disconnected
        if agent_id in agent_websockets:
            del agent_websockets[agent_id]
        if agent_id in connected_agents:
            connected_agents[agent_id]['status'] = 'offline'
            connected_agents[agent_id]['disconnected_at'] = datetime.utcnow().isoformat()
        
        print(f"[Agents] Agent {agent_id} disconnected")
    
    except Exception as e:
        print(f"[Agents] Error with agent {agent_id}: {e}")
        if agent_id in agent_websockets:
            del agent_websockets[agent_id]


async def handle_agent_message(websocket: WebSocket, agent_id: str, message: Dict[str, Any]):
    """Handle incoming message from agent."""
    message_type = message.get('type')
    
    print(f"[Agents] Received {message_type} from {agent_id}")
    
    if message_type == 'agent_status':
        # Update agent capabilities
        if agent_id in connected_agents:
            connected_agents[agent_id].update({
                'platform': message.get('platform'),
                'version': message.get('version'),
                'capabilities': message.get('capabilities', []),
                'supported_suppliers': message.get('supported_suppliers', [])
            })
        
        await websocket.send_json({
            'type': 'status_acknowledged',
            'timestamp': datetime.utcnow().isoformat()
        })
    
    elif message_type == 'search_results':
        # Process search results
        request_id = message.get('request_id')
        results = message.get('results', [])
        status = message.get('status')
        user_id = message.get('user_id')
        conversation_id = message.get('conversation_id')
        
        print(f"[Agents] Received {len(results)} search results for request {request_id}")
        
        # Forward results to user's WebSocket
        if user_id:
            try:
                await connection_manager.send_to_user(user_id, {
                    'type': 'search_results',
                    'request_id': request_id,
                    'results': results,
                    'status': status,
                    'conversation_id': conversation_id,
                    'timestamp': datetime.utcnow().isoformat()
                })
            except Exception as e:
                print(f"[Agents] Failed to forward results to user: {e}")
        
        # Acknowledge to agent
        await websocket.send_json({
            'type': 'results_received',
            'request_id': request_id,
            'timestamp': datetime.utcnow().isoformat()
        })
    
    elif message_type == 'order_result':
        # Process order results
        request_id = message.get('request_id')
        result = message.get('result')
        status = message.get('status')
        
        print(f"[Agents] Order result for request {request_id}: {status}")
        
        await websocket.send_json({
            'type': 'order_acknowledged',
            'request_id': request_id,
            'timestamp': datetime.utcnow().isoformat()
        })
    
    elif message_type == 'session_status':
        # Update session information
        sessions = message.get('sessions', [])
        
        if agent_id in connected_agents:
            connected_agents[agent_id]['sessions'] = sessions
    
    elif message_type == 'tab_screenshots':
        # Forward screenshots to all connected users
        screenshots = message.get('screenshots', {})
        urls = message.get('urls', {})
        
        # Broadcast to all connected users
        await connection_manager.broadcast({
            'type': 'browser_screenshots',
            'screenshots': screenshots,
            'urls': urls,
            'timestamp': message.get('timestamp', datetime.utcnow().isoformat())
        })
        
        print(f"[Agents] Broadcasting screenshots for {len(screenshots)} tabs")
    
    elif message_type == 'ping':
        # Heartbeat response
        await websocket.send_json({'type': 'pong'})


@router.get("/")
async def list_agents():
    """List all registered agents.
    
    Returns:
        List of connected and recently disconnected agents
    """
    return {
        'agents': list(connected_agents.values()),
        'total': len(connected_agents),
        'online': len([a for a in connected_agents.values() if a['status'] == 'online'])
    }


@router.get("/{agent_id}")
async def get_agent_details(agent_id: str):
    """Get details for a specific agent.
    
    Args:
        agent_id: Agent identifier
    
    Returns:
        Agent details including status, capabilities, and sessions
    """
    if agent_id not in connected_agents:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    return connected_agents[agent_id]


@router.post("/{agent_id}/assign-search")
async def assign_search_task(agent_id: str, task_data: Dict[str, Any]):
    """Assign a product search task to an agent.
    
    Args:
        agent_id: Target agent identifier
        task_data: Search parameters
    
    Returns:
        Task assignment confirmation
    """
    if agent_id not in agent_websockets:
        raise HTTPException(status_code=404, detail="Agent not connected")
    
    websocket = agent_websockets[agent_id]
    
    # Send search request to agent
    try:
        await websocket.send_json({
            'type': 'search_request',
            'data': task_data
        })
        
        return {
            'status': 'assigned',
            'agent_id': agent_id,
            'request_id': task_data.get('request_id'),
            'timestamp': datetime.utcnow().isoformat()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to assign task: {str(e)}")


@router.post("/{agent_id}/assign-order")
async def assign_order_task(agent_id: str, order_data: Dict[str, Any]):
    """Assign an order placement task to an agent.
    
    Args:
        agent_id: Target agent identifier
        order_data: Order details
    
    Returns:
        Task assignment confirmation
    """
    if agent_id not in agent_websockets:
        raise HTTPException(status_code=404, detail="Agent not connected")
    
    websocket = agent_websockets[agent_id]
    
    try:
        await websocket.send_json({
            'type': 'order_request',
            'data': order_data
        })
        
        return {
            'status': 'assigned',
            'agent_id': agent_id,
            'request_id': order_data.get('request_id'),
            'timestamp': datetime.utcnow().isoformat()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to assign order: {str(e)}")


@router.post("/{agent_id}/check-sessions")
async def check_supplier_sessions(agent_id: str, suppliers: List[str]):
    """Request agent to check supplier session status.
    
    Args:
        agent_id: Target agent identifier
        suppliers: List of supplier domains to check
    
    Returns:
        Request confirmation
    """
    if agent_id not in agent_websockets:
        raise HTTPException(status_code=404, detail="Agent not connected")
    
    websocket = agent_websockets[agent_id]
    
    try:
        await websocket.send_json({
            'type': 'session_check',
            'data': {'suppliers': suppliers}
        })
        
        return {
            'status': 'checking',
            'agent_id': agent_id,
            'suppliers': suppliers,
            'timestamp': datetime.utcnow().isoformat()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to check sessions: {str(e)}")
