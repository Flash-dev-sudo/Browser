"""Flow registry for managing AI flow handlers."""

import logging
from typing import Dict, Optional

from app.flows.base import BaseFlowHandler

logger = logging.getLogger(__name__)


class FlowRegistry:
    """Registry for managing AI flow handlers."""

    def __init__(self):
        """Initialize registry."""
        self._handlers: Dict[str, BaseFlowHandler] = {}

    def register(self, handler: BaseFlowHandler) -> None:
        """Register a flow handler."""
        flow_type = handler.flow_type
        if flow_type in self._handlers:
            logger.warning(f"Overriding existing handler for flow type: {flow_type}")

        self._handlers[flow_type] = handler
        logger.info(f"Registered flow handler: {flow_type} ({handler.__class__.__name__})")

    def get_handler(self, flow_type: str) -> Optional[BaseFlowHandler]:
        """Get a flow handler by type."""
        return self._handlers.get(flow_type)

    def list_handlers(self) -> Dict[str, str]:
        """List all registered handlers."""
        return {
            flow_type: handler.description
            for flow_type, handler in self._handlers.items()
        }

    def unregister(self, flow_type: str) -> bool:
        """Unregister a flow handler."""
        if flow_type in self._handlers:
            del self._handlers[flow_type]
            logger.info(f"Unregistered flow handler: {flow_type}")
            return True
        return False


# Global flow registry instance
flow_registry = FlowRegistry()


def register_handler(handler_class):
    """Decorator for registering flow handlers."""
    def decorator(cls):
        handler = cls()
        flow_registry.register(handler)
        return cls
    return decorator