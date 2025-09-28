"""Health check endpoints."""

from datetime import datetime

from fastapi import APIRouter

from app.schemas.common import BaseResponse

router = APIRouter()


@router.get("/")
async def health_check():
    """Health check endpoint."""
    return BaseResponse(
        success=True,
        message="AI Browser Backend is healthy",
        data={
            "timestamp": datetime.utcnow().isoformat(),
            "service": "ai-browser-backend",
            "version": "0.1.0"
        }
    )


@router.get("/ready")
async def readiness_check():
    """Readiness check endpoint."""
    # TODO: Add checks for database connectivity, AI service availability, etc.
    return BaseResponse(
        success=True,
        message="Service is ready",
        data={"ready": True}
    )