"""Main API router."""

from fastapi import APIRouter

from app.api.v1 import chat, flows, health, reminders, tabs

api_router = APIRouter()

# Include all route modules
api_router.include_router(health.router, prefix="/health", tags=["health"])
api_router.include_router(chat.router, prefix="/chat", tags=["chat"])
api_router.include_router(flows.router, prefix="/flows", tags=["flows"])
api_router.include_router(reminders.router, prefix="/reminders", tags=["reminders"])
api_router.include_router(tabs.router, prefix="/tabs", tags=["tabs"])