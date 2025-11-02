"""FastAPI application - Main entry point for ProcureBot backend API."""

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from contextlib import asynccontextmanager
import logging

from app.core.config import settings

# Configure logging
logging.basicConfig(
    level=settings.LOG_LEVEL,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan events."""
    logger.info("Starting ProcureBot API...")
    # TODO: Initialize database connection pool
    # TODO: Initialize Redis connection
    # TODO: Initialize AI clients
    yield
    logger.info("Shutting down ProcureBot API...")
    # TODO: Close database connections
    # TODO: Close Redis connection


# Create FastAPI application
app = FastAPI(
    title="ProcureBot API",
    description="Conversational AI-powered procurement platform for property management",
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Security Middleware
if settings.ENVIRONMENT == "production":
    app.add_middleware(
        TrustedHostMiddleware,
        allowed_hosts=["api.propertypro.com", "app.propertypro.com"]
    )


@app.get("/")
async def root():
    """Root endpoint - API status."""
    return {
        "service": "ProcureBot API",
        "version": "0.1.0",
        "status": "operational",
        "environment": settings.ENVIRONMENT,
    }


@app.get("/health")
async def health_check():
    """Health check endpoint for monitoring."""
    # TODO: Check database connectivity
    # TODO: Check Redis connectivity
    # TODO: Check AI service availability
    return {
        "status": "healthy",
        "checks": {
            "api": "ok",
            "database": "pending",
            "redis": "pending",
            "ai_services": "pending",
        }
    }


# Import and include routers
from app.routers import conversations, procurement, agents

app.include_router(conversations.router)
app.include_router(procurement.router)
app.include_router(agents.router)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8011,
        reload=settings.DEBUG,
        log_level=settings.LOG_LEVEL.lower(),
    )
