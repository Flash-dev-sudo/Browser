"""Chat dock API endpoints."""

import logging
import uuid
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_async_db
from app.models.chat import ChatMessage, ChatSession
from app.schemas.chat import (
    ChatMessage as ChatMessageSchema,
    ChatRequest,
    ChatResponse,
    ChatSession as ChatSessionSchema,
    ChatSessionCreate,
)
from app.schemas.common import BaseResponse
from app.services.orchestrator import orchestrator

# Import flow initialization to ensure handlers are registered
import app.flows.init_flows  # noqa

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/sessions", response_model=ChatSessionSchema)
async def create_chat_session(
    session_data: ChatSessionCreate,
    db: AsyncSession = Depends(get_async_db)
):
    """Create a new chat session."""
    try:
        # Check if session already exists
        result = await db.execute(
            select(ChatSession).where(ChatSession.session_id == session_data.session_id)
        )
        existing_session = result.scalar_one_or_none()

        if existing_session:
            return existing_session

        # Create new session
        session = ChatSession(
            session_id=session_data.session_id,
            is_active=session_data.is_active
        )

        db.add(session)
        await db.commit()
        await db.refresh(session)

        return session

    except Exception as e:
        logger.error(f"Failed to create chat session: {e}")
        raise HTTPException(status_code=500, detail="Failed to create chat session")


@router.get("/sessions/{session_id}", response_model=ChatSessionSchema)
async def get_chat_session(
    session_id: str,
    db: AsyncSession = Depends(get_async_db)
):
    """Get a chat session with its messages."""
    try:
        result = await db.execute(
            select(ChatSession).where(ChatSession.session_id == session_id)
        )
        session = result.scalar_one_or_none()

        if not session:
            raise HTTPException(status_code=404, detail="Chat session not found")

        return session

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get chat session: {e}")
        raise HTTPException(status_code=500, detail="Failed to get chat session")


@router.get("/sessions/{session_id}/messages", response_model=List[ChatMessageSchema])
async def get_chat_messages(
    session_id: str,
    limit: int = 50,
    offset: int = 0,
    db: AsyncSession = Depends(get_async_db)
):
    """Get messages for a chat session."""
    try:
        result = await db.execute(
            select(ChatMessage)
            .where(ChatMessage.session_id == session_id)
            .order_by(desc(ChatMessage.timestamp))
            .limit(limit)
            .offset(offset)
        )
        messages = result.scalars().all()

        # Return in chronological order
        return list(reversed(messages))

    except Exception as e:
        logger.error(f"Failed to get chat messages: {e}")
        raise HTTPException(status_code=500, detail="Failed to get chat messages")


@router.post("/message", response_model=ChatResponse)
async def send_chat_message(
    request: ChatRequest,
    db: AsyncSession = Depends(get_async_db)
):
    """Send a message and get AI response."""
    try:
        # Ensure session exists
        result = await db.execute(
            select(ChatSession).where(ChatSession.session_id == request.session_id)
        )
        session = result.scalar_one_or_none()

        if not session:
            # Create session if it doesn't exist
            session = ChatSession(
                session_id=request.session_id,
                is_active=True
            )
            db.add(session)
            await db.flush()

        # Save user message
        user_message = ChatMessage(
            session_id=request.session_id,
            role="user",
            content=request.message,
            page_url=request.page_context.get("url") if request.page_context else None,
            page_title=request.page_context.get("title") if request.page_context else None
        )
        db.add(user_message)

        # Process message through AI orchestrator
        context = {
            "session_id": request.session_id,
            "page_context": request.page_context
        }

        flow_response = await orchestrator.handle_message(request.message, context)

        # Save AI response
        ai_message = ChatMessage(
            session_id=request.session_id,
            role="assistant",
            content=str(flow_response.result),
            intent_type=flow_response.flow_type,
            flow_id=flow_response.metadata.get("handler") if flow_response.metadata else None
        )
        db.add(ai_message)

        await db.commit()

        return ChatResponse(
            response=str(flow_response.result),
            intent_type=flow_response.flow_type,
            flow_id=ai_message.flow_id,
            metadata=flow_response.metadata
        )

    except Exception as e:
        logger.error(f"Failed to process chat message: {e}")
        raise HTTPException(status_code=500, detail="Failed to process message")


@router.delete("/sessions/{session_id}")
async def delete_chat_session(
    session_id: str,
    db: AsyncSession = Depends(get_async_db)
):
    """Delete a chat session and all its messages."""
    try:
        result = await db.execute(
            select(ChatSession).where(ChatSession.session_id == session_id)
        )
        session = result.scalar_one_or_none()

        if not session:
            raise HTTPException(status_code=404, detail="Chat session not found")

        await db.delete(session)
        await db.commit()

        return BaseResponse(
            success=True,
            message="Chat session deleted successfully"
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to delete chat session: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete chat session")