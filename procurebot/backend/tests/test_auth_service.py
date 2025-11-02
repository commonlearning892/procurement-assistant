"""Authentication service - JWT-based authentication with MFA support.

Tests written FIRST following TDD methodology.
"""

import pytest
from datetime import datetime, timedelta
from unittest.mock import AsyncMock, MagicMock
from uuid import uuid4

from app.services.auth import (
    AuthService,
    hash_password,
    verify_password,
    create_access_token,
    verify_access_token,
)
from app.models.schemas import User, UserRole


class TestPasswordHashing:
    """Test password hashing and verification."""

    def test_hash_password_creates_hash(self):
        """Test that password hashing creates a hash."""
        password = "SecurePassword123!"
        hashed = hash_password(password)
        
        assert hashed != password
        assert len(hashed) > 20
        assert hashed.startswith("$")

    def test_verify_password_correct(self):
        """Test verifying correct password."""
        password = "SecurePassword123!"
        hashed = hash_password(password)
        
        assert verify_password(password, hashed) is True

    def test_verify_password_incorrect(self):
        """Test verifying incorrect password."""
        password = "SecurePassword123!"
        hashed = hash_password(password)
        
        assert verify_password("WrongPassword", hashed) is False

    def test_same_password_different_hashes(self):
        """Test that same password produces different hashes."""
        password = "SecurePassword123!"
        hash1 = hash_password(password)
        hash2 = hash_password(password)
        
        assert hash1 != hash2
        assert verify_password(password, hash1)
        assert verify_password(password, hash2)


class TestJWTTokens:
    """Test JWT token generation and verification."""

    def test_create_access_token(self):
        """Test creating access token."""
        user_id = str(uuid4())
        tenant_id = str(uuid4())
        
        token = create_access_token(
            data={"sub": user_id, "tenant_id": tenant_id}
        )
        
        assert isinstance(token, str)
        assert len(token) > 50

    def test_verify_access_token_valid(self):
        """Test verifying valid access token."""
        user_id = str(uuid4())
        tenant_id = str(uuid4())
        
        token = create_access_token(
            data={"sub": user_id, "tenant_id": tenant_id}
        )
        
        payload = verify_access_token(token)
        
        assert payload is not None
        assert payload["sub"] == user_id
        assert payload["tenant_id"] == tenant_id

    def test_verify_access_token_expired(self):
        """Test that expired tokens are rejected."""
        user_id = str(uuid4())
        
        token = create_access_token(
            data={"sub": user_id},
            expires_delta=timedelta(seconds=-1)  # Already expired
        )
        
        payload = verify_access_token(token)
        
        assert payload is None

    def test_verify_access_token_invalid(self):
        """Test that invalid tokens are rejected."""
        payload = verify_access_token("invalid.token.here")
        
        assert payload is None


class TestAuthService:
    """Test authentication service."""

    @pytest.fixture
    def auth_service(self, mock_db_session):
        """Create auth service with mocked database."""
        return AuthService(db_session=mock_db_session)

    @pytest.mark.asyncio
    async def test_register_user_success(self, auth_service, mock_db_session):
        """Test successful user registration."""
        tenant_id = uuid4()
        email = "test@example.com"
        password = "SecurePassword123!"
        
        # Mock database operations
        mock_db_session.execute.return_value = AsyncMock(
            scalars=MagicMock(return_value=MagicMock(first=MagicMock(return_value=None)))
        )
        
        result = await auth_service.register_user(
            tenant_id=tenant_id,
            email=email,
            first_name="Test",
            last_name="User",
            password=password,
        )
        
        assert result["success"] is True
        assert "user_id" in result
        assert "access_token" in result

    @pytest.mark.asyncio
    async def test_register_user_duplicate_email(self, auth_service, mock_db_session):
        """Test that duplicate email registration fails."""
        tenant_id = uuid4()
        email = "existing@example.com"
        
        # Mock existing user
        existing_user = MagicMock()
        mock_db_session.execute.return_value = AsyncMock(
            scalars=MagicMock(return_value=MagicMock(first=MagicMock(return_value=existing_user)))
        )
        
        result = await auth_service.register_user(
            tenant_id=tenant_id,
            email=email,
            first_name="Test",
            last_name="User",
            password="password",
        )
        
        assert result["success"] is False
        assert "already exists" in result["error"].lower()

    @pytest.mark.asyncio
    async def test_login_success(self, auth_service, mock_db_session):
        """Test successful login."""
        email = "test@example.com"
        password = "SecurePassword123!"
        hashed_password = hash_password(password)
        
        # Mock user
        mock_user = MagicMock()
        mock_user.id = uuid4()
        mock_user.tenant_id = uuid4()
        mock_user.email = email
        mock_user.password_hash = hashed_password
        mock_user.role = UserRole.USER
        
        mock_db_session.execute.return_value = AsyncMock(
            scalars=MagicMock(return_value=MagicMock(first=MagicMock(return_value=mock_user)))
        )
        
        result = await auth_service.login(email, password)
        
        assert result["success"] is True
        assert "access_token" in result
        assert result["user"]["email"] == email

    @pytest.mark.asyncio
    async def test_login_invalid_credentials(self, auth_service, mock_db_session):
        """Test login with invalid credentials."""
        email = "test@example.com"
        password = "WrongPassword"
        
        # Mock no user found
        mock_db_session.execute.return_value = AsyncMock(
            scalars=MagicMock(return_value=MagicMock(first=MagicMock(return_value=None)))
        )
        
        result = await auth_service.login(email, password)
        
        assert result["success"] is False
        assert "invalid" in result["error"].lower()

    @pytest.mark.asyncio
    async def test_get_current_user(self, auth_service, mock_db_session):
        """Test getting current user from token."""
        user_id = uuid4()
        tenant_id = uuid4()
        
        token = create_access_token(
            data={"sub": str(user_id), "tenant_id": str(tenant_id)}
        )
        
        # Mock user
        mock_user = MagicMock()
        mock_user.id = user_id
        mock_user.tenant_id = tenant_id
        mock_user.email = "test@example.com"
        
        mock_db_session.execute.return_value = AsyncMock(
            scalars=MagicMock(return_value=MagicMock(first=MagicMock(return_value=mock_user)))
        )
        
        user = await auth_service.get_current_user(token)
        
        assert user is not None
        assert user.id == user_id

    @pytest.mark.asyncio
    async def test_get_current_user_invalid_token(self, auth_service):
        """Test that invalid token returns None."""
        user = await auth_service.get_current_user("invalid.token")
        
        assert user is None

    @pytest.mark.asyncio
    async def test_check_permission_admin(self, auth_service):
        """Test admin has all permissions."""
        user = MagicMock()
        user.role = UserRole.ADMIN
        
        has_permission = await auth_service.check_permission(user, "any_action")
        
        assert has_permission is True

    @pytest.mark.asyncio
    async def test_check_permission_custom(self, auth_service):
        """Test custom permission checking."""
        user = MagicMock()
        user.role = UserRole.USER
        user.permissions = {"can_approve_orders": True}
        
        has_permission = await auth_service.check_permission(user, "approve_orders")
        
        assert has_permission is True

    @pytest.mark.asyncio
    async def test_check_permission_denied(self, auth_service):
        """Test permission denied."""
        user = MagicMock()
        user.role = UserRole.READONLY
        user.permissions = {}
        
        has_permission = await auth_service.check_permission(user, "delete_data")
        
        assert has_permission is False
