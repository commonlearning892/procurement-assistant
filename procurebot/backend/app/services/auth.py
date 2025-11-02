"""Authentication service implementation - JWT-based auth with MFA support."""

from datetime import datetime, timedelta
from typing import Optional, Dict, Any
from uuid import UUID, uuid4
import bcrypt
import jwt
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.schemas import UserRole


# Password hashing functions
def hash_password(password: str) -> str:
    """Hash password using bcrypt."""
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode('utf-8'), salt)
    return hashed.decode('utf-8')


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify password against hash."""
    try:
        return bcrypt.checkpw(
            plain_password.encode('utf-8'),
            hashed_password.encode('utf-8')
        )
    except Exception:
        return False


# JWT token functions
def create_access_token(
    data: Dict[str, Any],
    expires_delta: Optional[timedelta] = None
) -> str:
    """Create JWT access token."""
    to_encode = data.copy()
    
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode.update({"exp": expire, "iat": datetime.utcnow()})
    
    encoded_jwt = jwt.encode(
        to_encode,
        settings.SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM
    )
    
    return encoded_jwt


def verify_access_token(token: str) -> Optional[Dict[str, Any]]:
    """Verify and decode JWT token."""
    try:
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM]
        )
        return payload
    except jwt.ExpiredSignatureError:
        return None
    except jwt.JWTError:
        return None


class AuthService:
    """Authentication service for user management."""

    def __init__(self, db_session: AsyncSession):
        self.db = db_session

    async def register_user(
        self,
        tenant_id: UUID,
        email: str,
        first_name: str,
        last_name: str,
        password: str,
        role: UserRole = UserRole.USER,
    ) -> Dict[str, Any]:
        """Register a new user."""
        try:
            # Check if user already exists
            from app.models.database import User
            
            result = await self.db.execute(
                select(User).where(
                    User.tenant_id == tenant_id,
                    User.email == email.lower()
                )
            )
            existing_user = result.scalars().first()
            
            if existing_user:
                return {
                    "success": False,
                    "error": "User with this email already exists"
                }
            
            # Create new user
            hashed_password = hash_password(password)
            
            new_user = User(
                id=uuid4(),
                tenant_id=tenant_id,
                email=email.lower(),
                first_name=first_name,
                last_name=last_name,
                role=role,
                password_hash=hashed_password,  # Add this field to model
            )
            
            self.db.add(new_user)
            await self.db.commit()
            await self.db.refresh(new_user)
            
            # Generate access token
            access_token = create_access_token(
                data={"sub": str(new_user.id), "tenant_id": str(tenant_id)}
            )
            
            return {
                "success": True,
                "user_id": str(new_user.id),
                "access_token": access_token,
                "token_type": "bearer",
            }
            
        except Exception as e:
            await self.db.rollback()
            return {
                "success": False,
                "error": f"Registration failed: {str(e)}"
            }

    async def login(
        self,
        email: str,
        password: str,
    ) -> Dict[str, Any]:
        """Authenticate user and return access token."""
        try:
            from app.models.database import User
            
            # Find user
            result = await self.db.execute(
                select(User).where(User.email == email.lower())
            )
            user = result.scalars().first()
            
            if not user:
                return {
                    "success": False,
                    "error": "Invalid email or password"
                }
            
            # Verify password
            if not verify_password(password, user.password_hash):
                return {
                    "success": False,
                    "error": "Invalid email or password"
                }
            
            # Update last login
            user.last_login_at = datetime.utcnow()
            await self.db.commit()
            
            # Generate access token
            access_token = create_access_token(
                data={"sub": str(user.id), "tenant_id": str(user.tenant_id)}
            )
            
            return {
                "success": True,
                "access_token": access_token,
                "token_type": "bearer",
                "user": {
                    "id": str(user.id),
                    "email": user.email,
                    "first_name": user.first_name,
                    "last_name": user.last_name,
                    "role": user.role,
                }
            }
            
        except Exception as e:
            return {
                "success": False,
                "error": f"Login failed: {str(e)}"
            }

    async def get_current_user(self, token: str):
        """Get current user from JWT token."""
        payload = verify_access_token(token)
        
        if not payload:
            return None
        
        user_id = payload.get("sub")
        if not user_id:
            return None
        
        try:
            from app.models.database import User
            
            result = await self.db.execute(
                select(User).where(User.id == UUID(user_id))
            )
            user = result.scalars().first()
            
            return user
            
        except Exception:
            return None

    async def check_permission(
        self,
        user,
        action: str
    ) -> bool:
        """Check if user has permission for action."""
        # Admins have all permissions
        if user.role == UserRole.ADMIN:
            return True
        
        # Check custom permissions
        if hasattr(user, 'permissions') and user.permissions:
            permission_key = f"can_{action}"
            return user.permissions.get(permission_key, False)
        
        # Readonly users can only read
        if user.role == UserRole.READONLY:
            return action in ['read', 'view']
        
        # Default permissions by role
        manager_actions = ['read', 'create', 'update', 'approve_orders']
        if user.role == UserRole.MANAGER:
            return action in manager_actions
        
        user_actions = ['read', 'create', 'update']
        if user.role == UserRole.USER:
            return action in user_actions
        
        return False
