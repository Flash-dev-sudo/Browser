"""Tab-related database models."""

from datetime import datetime
from typing import Optional

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class TabGroup(Base):
    """Tab group model for organizing tabs by topic/category."""

    __tablename__ = "tab_groups"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(255))
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    color: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)  # For UI theming

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationship
    tabs: Mapped[list["Tab"]] = relationship("Tab", back_populates="group", cascade="all, delete-orphan")


class Tab(Base):
    """Tab model for storing tab information and metadata."""

    __tablename__ = "tabs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    url: Mapped[str] = mapped_column(String(2048))
    title: Mapped[str] = mapped_column(String(512))
    favicon_url: Mapped[Optional[str]] = mapped_column(String(2048), nullable=True)

    # Content metadata
    domain: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    keywords: Mapped[Optional[str]] = mapped_column(Text, nullable=True)  # Comma-separated

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    last_accessed: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Grouping
    group_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("tab_groups.id"), nullable=True)

    # AI-generated metadata
    topic_category: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    content_summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Relationship
    group: Mapped[Optional["TabGroup"]] = relationship("TabGroup", back_populates="tabs")