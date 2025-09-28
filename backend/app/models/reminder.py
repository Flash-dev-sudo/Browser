"""Reminder-related database models."""

from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class Reminder(Base):
    """Reminder model for scheduling and managing user reminders."""

    __tablename__ = "reminders"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    title: Mapped[str] = mapped_column(String(255))
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Timing
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    remind_at: Mapped[datetime] = mapped_column(DateTime, index=True)

    # Status
    is_completed: Mapped[bool] = mapped_column(Boolean, default=False)
    is_cancelled: Mapped[bool] = mapped_column(Boolean, default=False)
    notified_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

    # Optional context
    page_url: Mapped[Optional[str]] = mapped_column(String(2048), nullable=True)
    page_title: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)
    session_id: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    @property
    def is_due(self) -> bool:
        """Check if reminder is due."""
        return (
            not self.is_completed
            and not self.is_cancelled
            and self.remind_at <= datetime.utcnow()
        )

    @property
    def is_active(self) -> bool:
        """Check if reminder is active (not completed or cancelled)."""
        return not self.is_completed and not self.is_cancelled