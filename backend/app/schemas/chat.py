"""Chat-related Pydantic schemas."""

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel


class ChatMessageBase(BaseModel):
    """Base chat message schema."""

    role: str  # 'user' or 'assistant'
    content: str
    page_url: Optional[str] = None
    page_title: Optional[str] = None
    intent_type: Optional[str] = None
    flow_id: Optional[str] = None


class ChatMessageCreate(ChatMessageBase):
    """Schema for creating a chat message."""

    session_id: str


class ChatMessage(ChatMessageBase):
    """Chat message schema with ID and timestamp."""

    id: int
    session_id: str
    timestamp: datetime

    class Config:
        from_attributes = True


class ChatSessionBase(BaseModel):
    """Base chat session schema."""

    is_active: bool = True


class ChatSessionCreate(ChatSessionBase):
    """Schema for creating a chat session."""

    session_id: str


class ChatSession(ChatSessionBase):
    """Chat session schema with metadata."""

    id: int
    session_id: str
    created_at: datetime
    updated_at: datetime
    messages: List[ChatMessage] = []

    class Config:
        from_attributes = True


class ChatRequest(BaseModel):
    """Schema for chat requests."""

    message: str
    session_id: str
    page_context: Optional[dict] = None


class ChatResponse(BaseModel):
    """Schema for chat responses."""

    response: str
    intent_type: Optional[str] = None
    flow_id: Optional[str] = None
    metadata: Optional[dict] = None