"""WebSocket connection manager for real-time communication.

Manages WebSocket connections for conversational AI and agent communication.
"""

import asyncio
import json
import logging
from typing import Dict, List, Set, Optional
from datetime import datetime
from uuid import UUID
import structlog

logger = structlog.get_logger(__name__)


class ConnectionManager:
    """Manages WebSocket connections for users and agents."""

    def __init__(self):
        # Active connections: user_id -> List[WebSocket]
        self.user_connections: Dict[str, List] = {}
        
        # Agent connections: agent_id -> WebSocket
        self.agent_connections: Dict[str, any] = {}
        
        # Tenant connections for broadcasting
        self.tenant_connections: Dict[str, Set[str]] = {}
        
        # Connection metadata
        self.connection_metadata: Dict[str, Dict] = {}
        
        # Heartbeat tracking
        self.last_heartbeat: Dict[str, datetime] = {}

    async def connect_user(
        self, 
        websocket, 
        user_id: str, 
        tenant_id: str
    ) -> str:
        """Register a user WebSocket connection."""
        connection_id = f"user_{user_id}_{datetime.utcnow().timestamp()}"
        
        # Add to user connections
        if user_id not in self.user_connections:
            self.user_connections[user_id] = []
        self.user_connections[user_id].append(websocket)
        
        # Add to tenant connections
        if tenant_id not in self.tenant_connections:
            self.tenant_connections[tenant_id] = set()
        self.tenant_connections[tenant_id].add(user_id)
        
        # Store metadata
        self.connection_metadata[connection_id] = {
            "user_id": user_id,
            "tenant_id": tenant_id,
            "type": "user",
            "connected_at": datetime.utcnow(),
            "websocket": websocket,
        }
        
        # Initialize heartbeat
        self.last_heartbeat[connection_id] = datetime.utcnow()
        
        logger.info("user_connected", user_id=user_id, connection_id=connection_id)
        
        return connection_id

    async def connect_agent(
        self,
        websocket,
        agent_id: str,
        user_id: str,
        tenant_id: str,
    ) -> str:
        """Register an agent WebSocket connection."""
        connection_id = f"agent_{agent_id}"
        
        # Add to agent connections
        self.agent_connections[agent_id] = websocket
        
        # Store metadata
        self.connection_metadata[connection_id] = {
            "agent_id": agent_id,
            "user_id": user_id,
            "tenant_id": tenant_id,
            "type": "agent",
            "connected_at": datetime.utcnow(),
            "websocket": websocket,
        }
        
        # Initialize heartbeat
        self.last_heartbeat[connection_id] = datetime.utcnow()
        
        logger.info("agent_connected", agent_id=agent_id, connection_id=connection_id)
        
        return connection_id

    async def disconnect(self, connection_id: str):
        """Disconnect and cleanup a connection."""
        if connection_id not in self.connection_metadata:
            return
        
        metadata = self.connection_metadata[connection_id]
        
        if metadata["type"] == "user":
            user_id = metadata["user_id"]
            websocket = metadata["websocket"]
            
            if user_id in self.user_connections:
                try:
                    self.user_connections[user_id].remove(websocket)
                    if not self.user_connections[user_id]:
                        del self.user_connections[user_id]
                except ValueError:
                    pass
        
        elif metadata["type"] == "agent":
            agent_id = metadata["agent_id"]
            if agent_id in self.agent_connections:
                del self.agent_connections[agent_id]
        
        # Cleanup
        del self.connection_metadata[connection_id]
        self.last_heartbeat.pop(connection_id, None)
        
        logger.info("connection_closed", connection_id=connection_id)

    async def send_to_user(self, user_id: str, message: Dict):
        """Send message to all user connections."""
        if user_id not in self.user_connections:
            logger.warning("user_not_connected", user_id=user_id)
            return
        
        disconnected = []
        for websocket in self.user_connections[user_id]:
            try:
                await websocket.send_text(json.dumps(message))
            except Exception as e:
                logger.error("send_failed", user_id=user_id, error=str(e))
                disconnected.append(websocket)
        
        # Remove disconnected sockets
        for ws in disconnected:
            self.user_connections[user_id].remove(ws)

    async def send_to_agent(self, agent_id: str, message: Dict):
        """Send message to agent."""
        if agent_id not in self.agent_connections:
            logger.warning("agent_not_connected", agent_id=agent_id)
            return False
        
        try:
            websocket = self.agent_connections[agent_id]
            await websocket.send_text(json.dumps(message))
            return True
        except Exception as e:
            logger.error("send_to_agent_failed", agent_id=agent_id, error=str(e))
            return False

    async def broadcast_to_tenant(self, tenant_id: str, message: Dict):
        """Broadcast message to all users in a tenant."""
        if tenant_id not in self.tenant_connections:
            return
        
        for user_id in self.tenant_connections[tenant_id]:
            await self.send_to_user(user_id, message)
    
    async def broadcast(self, message: Dict):
        """Broadcast message to all connected users."""
        for user_id in list(self.user_connections.keys()):
            await self.send_to_user(user_id, message)

    async def handle_heartbeat(self, connection_id: str):
        """Update heartbeat timestamp."""
        self.last_heartbeat[connection_id] = datetime.utcnow()

    async def check_stale_connections(self, timeout_seconds: int = 60):
        """Check for and cleanup stale connections."""
        now = datetime.utcnow()
        stale = []
        
        for connection_id, last_beat in self.last_heartbeat.items():
            if (now - last_beat).total_seconds() > timeout_seconds:
                stale.append(connection_id)
        
        for connection_id in stale:
            logger.warning("stale_connection_cleanup", connection_id=connection_id)
            await self.disconnect(connection_id)

    def get_connection_count(self) -> Dict[str, int]:
        """Get connection statistics."""
        return {
            "total_users": len(self.user_connections),
            "total_agents": len(self.agent_connections),
            "total_connections": len(self.connection_metadata),
        }

    def is_agent_online(self, agent_id: str) -> bool:
        """Check if agent is currently connected."""
        return agent_id in self.agent_connections


# Global connection manager instance
connection_manager = ConnectionManager()
