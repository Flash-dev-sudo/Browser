"""Reminder-related Pydantic schemas."""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class ReminderBase(BaseModel):
    """Base reminder schema."""

    title: str
    description: Optional[str] = None
    page_url: Optional[str] = None
    page_title: Optional[str] = None
    session_id: Optional[str] = None


class ReminderCreate(ReminderBase):
    """Schema for creating reminders."""

    remind_at: datetime


class ReminderUpdate(BaseModel):
    """Schema for updating reminders."""

    title: Optional[str] = None
    description: Optional[str] = None
    remind_at: Optional[datetime] = None
    is_completed: Optional[bool] = None
    is_cancelled: Optional[bool] = None


class Reminder(ReminderBase):
    """Complete reminder schema."""

    id: int
    created_at: datetime
    remind_at: datetime
    is_completed: bool
    is_cancelled: bool
    notified_at: Optional[datetime] = None

    class Config:
        from_attributes = True