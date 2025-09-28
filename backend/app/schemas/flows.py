"""AI flows-related Pydantic schemas."""

from typing import Any, Dict, List, Optional

from pydantic import BaseModel


class IntentClassification(BaseModel):
    """Schema for intent classification results."""

    intent_type: str
    confidence: float
    parameters: Optional[Dict[str, Any]] = None


class FlowRequest(BaseModel):
    """Schema for flow execution requests."""

    flow_type: str
    parameters: Dict[str, Any]
    context: Optional[Dict[str, Any]] = None


class FlowResponse(BaseModel):
    """Schema for flow execution responses."""

    flow_type: str
    success: bool
    result: Any
    metadata: Optional[Dict[str, Any]] = None
    error: Optional[str] = None


class PageSummarizationRequest(BaseModel):
    """Schema for page summarization requests."""

    url: str
    content: Optional[str] = None
    title: Optional[str] = None


class PageSummarizationResponse(BaseModel):
    """Schema for page summarization responses."""

    summary: str
    key_points: List[str]
    word_count: Optional[int] = None


class TabGroupingRequest(BaseModel):
    """Schema for tab auto-grouping requests."""

    tabs: List[Dict[str, Any]]
    existing_groups: Optional[List[Dict[str, Any]]] = None


class TabGroupingResponse(BaseModel):
    """Schema for tab auto-grouping responses."""

    groups: List[Dict[str, Any]]
    ungrouped_tabs: List[Dict[str, Any]]


class ReminderRequest(BaseModel):
    """Schema for reminder creation requests."""

    title: str
    description: Optional[str] = None
    remind_in: str  # Natural language like "5 minutes", "tomorrow at 2pm"
    context: Optional[Dict[str, Any]] = None