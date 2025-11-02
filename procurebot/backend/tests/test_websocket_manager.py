"""Tests for WebSocket connection manager - TDD approach."""

import pytest
from unittest.mock import AsyncMock, MagicMock
from datetime import datetime, timedelta

from app.services.websocket_manager import ConnectionManager


class TestConnectionManager:
    """Test WebSocket connection management."""

    @pytest.fixture
    def connection_manager(self):
        """Create connection manager instance."""
        return ConnectionManager()

    @pytest.fixture
    def mock_websocket(self):
        """Create mock WebSocket."""
        ws = AsyncMock()
        ws.send_text = AsyncMock()
        return ws

    @pytest.mark.asyncio
    async def test_connect_user(self, connection_manager, mock_websocket):
        """Test user connection registration."""
        user_id = "user-123"
        tenant_id = "tenant-456"
        
        connection_id = await connection_manager.connect_user(
            mock_websocket, user_id, tenant_id
        )
        
        assert connection_id.startswith("user_")
        assert user_id in connection_manager.user_connections
        assert len(connection_manager.user_connections[user_id]) == 1
        assert tenant_id in connection_manager.tenant_connections
        assert connection_id in connection_manager.connection_metadata

    @pytest.mark.asyncio
    async def test_connect_multiple_user_sessions(self, connection_manager, mock_websocket):
        """Test multiple connections for same user."""
        user_id = "user-123"
        tenant_id = "tenant-456"
        
        ws1 = AsyncMock()
        ws2 = AsyncMock()
        
        conn_id1 = await connection_manager.connect_user(ws1, user_id, tenant_id)
        conn_id2 = await connection_manager.connect_user(ws2, user_id, tenant_id)
        
        assert len(connection_manager.user_connections[user_id]) == 2
        assert conn_id1 != conn_id2

    @pytest.mark.asyncio
    async def test_connect_agent(self, connection_manager, mock_websocket):
        """Test agent connection registration."""
        agent_id = "agent-789"
        user_id = "user-123"
        tenant_id = "tenant-456"
        
        connection_id = await connection_manager.connect_agent(
            mock_websocket, agent_id, user_id, tenant_id
        )
        
        assert connection_id == f"agent_{agent_id}"
        assert agent_id in connection_manager.agent_connections
        assert connection_manager.is_agent_online(agent_id)

    @pytest.mark.asyncio
    async def test_disconnect_user(self, connection_manager, mock_websocket):
        """Test user disconnection."""
        user_id = "user-123"
        tenant_id = "tenant-456"
        
        connection_id = await connection_manager.connect_user(
            mock_websocket, user_id, tenant_id
        )
        
        await connection_manager.disconnect(connection_id)
        
        assert user_id not in connection_manager.user_connections
        assert connection_id not in connection_manager.connection_metadata

    @pytest.mark.asyncio
    async def test_send_to_user(self, connection_manager, mock_websocket):
        """Test sending message to user."""
        user_id = "user-123"
        tenant_id = "tenant-456"
        
        await connection_manager.connect_user(mock_websocket, user_id, tenant_id)
        
        message = {"type": "test", "data": "hello"}
        await connection_manager.send_to_user(user_id, message)
        
        mock_websocket.send_text.assert_called_once()
        call_args = mock_websocket.send_text.call_args[0][0]
        assert "test" in call_args

    @pytest.mark.asyncio
    async def test_send_to_agent(self, connection_manager, mock_websocket):
        """Test sending message to agent."""
        agent_id = "agent-789"
        user_id = "user-123"
        tenant_id = "tenant-456"
        
        await connection_manager.connect_agent(
            mock_websocket, agent_id, user_id, tenant_id
        )
        
        message = {"type": "command", "action": "search"}
        result = await connection_manager.send_to_agent(agent_id, message)
        
        assert result is True
        mock_websocket.send_text.assert_called_once()

    @pytest.mark.asyncio
    async def test_send_to_nonexistent_user(self, connection_manager):
        """Test sending to disconnected user."""
        message = {"type": "test"}
        await connection_manager.send_to_user("nonexistent-user", message)
        # Should not raise exception

    @pytest.mark.asyncio
    async def test_broadcast_to_tenant(self, connection_manager):
        """Test broadcasting message to all tenant users."""
        tenant_id = "tenant-456"
        
        ws1 = AsyncMock()
        ws2 = AsyncMock()
        
        await connection_manager.connect_user(ws1, "user-1", tenant_id)
        await connection_manager.connect_user(ws2, "user-2", tenant_id)
        
        message = {"type": "broadcast", "data": "announcement"}
        await connection_manager.broadcast_to_tenant(tenant_id, message)
        
        ws1.send_text.assert_called_once()
        ws2.send_text.assert_called_once()

    @pytest.mark.asyncio
    async def test_heartbeat_tracking(self, connection_manager, mock_websocket):
        """Test heartbeat timestamp updates."""
        user_id = "user-123"
        tenant_id = "tenant-456"
        
        connection_id = await connection_manager.connect_user(
            mock_websocket, user_id, tenant_id
        )
        
        initial_heartbeat = connection_manager.last_heartbeat[connection_id]
        
        # Simulate some time passing
        await connection_manager.handle_heartbeat(connection_id)
        
        updated_heartbeat = connection_manager.last_heartbeat[connection_id]
        assert updated_heartbeat >= initial_heartbeat

    @pytest.mark.asyncio
    async def test_stale_connection_cleanup(self, connection_manager, mock_websocket):
        """Test cleanup of stale connections."""
        user_id = "user-123"
        tenant_id = "tenant-456"
        
        connection_id = await connection_manager.connect_user(
            mock_websocket, user_id, tenant_id
        )
        
        # Simulate stale connection by setting old heartbeat
        connection_manager.last_heartbeat[connection_id] = datetime.utcnow() - timedelta(seconds=120)
        
        await connection_manager.check_stale_connections(timeout_seconds=60)
        
        # Connection should be cleaned up
        assert connection_id not in connection_manager.connection_metadata

    def test_get_connection_count(self, connection_manager):
        """Test connection statistics."""
        stats = connection_manager.get_connection_count()
        
        assert "total_users" in stats
        assert "total_agents" in stats
        assert "total_connections" in stats
        assert all(isinstance(v, int) for v in stats.values())

    def test_is_agent_online(self, connection_manager):
        """Test agent online status check."""
        agent_id = "agent-789"
        
        assert connection_manager.is_agent_online(agent_id) is False
        
        # After connecting, should be online
        # (would need async test for full flow)

    @pytest.mark.asyncio
    async def test_send_to_agent_when_offline(self, connection_manager):
        """Test sending to offline agent returns False."""
        result = await connection_manager.send_to_agent("offline-agent", {"test": "data"})
        
        assert result is False
