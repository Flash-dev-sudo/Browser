"""Tab-related Pydantic schemas."""

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel


class TabGroupBase(BaseModel):
    """Base tab group schema."""

    name: str
    description: Optional[str] = None
    color: Optional[str] = None


class TabGroupCreate(TabGroupBase):
    """Schema for creating tab groups."""

    pass


class TabGroup(TabGroupBase):
    """Complete tab group schema."""

    id: int
    created_at: datetime
    updated_at: datetime
    tabs: List["Tab"] = []

    class Config:
        from_attributes = True


class TabBase(BaseModel):
    """Base tab schema."""

    url: str
    title: str
    favicon_url: Optional[str] = None
    domain: Optional[str] = None
    description: Optional[str] = None
    keywords: Optional[str] = None
    topic_category: Optional[str] = None
    content_summary: Optional[str] = None


class TabCreate(TabBase):
    """Schema for creating tabs."""

    pass


class TabUpdate(BaseModel):
    """Schema for updating tabs."""

    title: Optional[str] = None
    favicon_url: Optional[str] = None
    description: Optional[str] = None
    keywords: Optional[str] = None
    topic_category: Optional[str] = None
    content_summary: Optional[str] = None
    group_id: Optional[int] = None
    last_accessed: Optional[datetime] = None


class Tab(TabBase):
    """Complete tab schema."""

    id: int
    created_at: datetime
    last_accessed: datetime
    updated_at: datetime
    group_id: Optional[int] = None
    group: Optional[TabGroup] = None

    class Config:
        from_attributes = True


# Update forward reference
TabGroup.model_rebuild()