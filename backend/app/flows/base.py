"""Base classes for AI flows."""

from abc import ABC, abstractmethod
from typing import Any, Dict

from app.schemas.flows import FlowRequest


class BaseFlowHandler(ABC):
    """Base class for all flow handlers."""

    @property
    @abstractmethod
    def flow_type(self) -> str:
        """Return the flow type identifier."""
        pass

    @property
    @abstractmethod
    def description(self) -> str:
        """Return a description of what this flow does."""
        pass

    @abstractmethod
    async def execute(self, request: FlowRequest) -> Any:
        """Execute the flow with the given request."""
        pass

    def validate_request(self, request: FlowRequest) -> bool:
        """Validate the flow request. Override if custom validation is needed."""
        return request.flow_type == self.flow_type

    async def pre_execute(self, request: FlowRequest) -> Dict[str, Any]:
        """Pre-execution hook. Override for custom setup."""
        return {}

    async def post_execute(self, request: FlowRequest, result: Any) -> Any:
        """Post-execution hook. Override for custom cleanup or result transformation."""
        return result