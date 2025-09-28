"""Main FastAPI application for AI Browser Backend."""

import logging
from contextlib import asynccontextmanager
from typing import AsyncGenerator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware

from app.api.router import api_router
from app.core.config import settings
from app.core.database import init_db
from app.services.scheduler import scheduler_service

# Configure logging
logging.basicConfig(level=getattr(logging, settings.LOG_LEVEL))
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    """Application lifespan manager."""
    logger.info("Starting AI Browser Backend...")

    # Initialize database
    await init_db()

    # Start scheduler for reminders
    scheduler_service.start()

    logger.info("Backend startup complete")

    yield

    logger.info("Shutting down AI Browser Backend...")
    # Cleanup
    scheduler_service.shutdown()
    logger.info("Backend shutdown complete")


def create_application() -> FastAPI:
    """Create and configure FastAPI application."""
    app = FastAPI(
        title="AI Browser Backend",
        description="Backend API for AI-first consumer browser with orchestration and flow management",
        version="0.1.0",
        lifespan=lifespan,
        docs_url="/docs" if settings.DEBUG else None,
        redoc_url="/redoc" if settings.DEBUG else None,
    )

    # Add middleware
    if settings.ALLOWED_ORIGINS:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=settings.ALLOWED_ORIGINS,
            allow_credentials=True,
            allow_methods=["*"],
            allow_headers=["*"],
        )

    app.add_middleware(
        TrustedHostMiddleware,
        allowed_hosts=["localhost", "127.0.0.1", "0.0.0.0"]
    )

    # Include API router
    app.include_router(api_router, prefix="/api/v1")

    return app


app = create_application()