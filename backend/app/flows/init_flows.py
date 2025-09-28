"""Initialize and register all AI flows."""

import logging

from app.flows.registry import flow_registry
from app.flows.reminders import ReminderHandler
from app.flows.summarization import PageSummarizationHandler
from app.flows.tab_grouping import TabGroupingHandler

logger = logging.getLogger(__name__)


def initialize_flows():
    """Initialize and register all AI flow handlers."""
    logger.info("Initializing AI flows...")

    # Register all handlers
    handlers = [
        PageSummarizationHandler(),
        TabGroupingHandler(),
        ReminderHandler(),
    ]

    for handler in handlers:
        flow_registry.register(handler)

    logger.info(f"Registered {len(handlers)} AI flow handlers")

    # Log registered handlers
    registered = flow_registry.list_handlers()
    for flow_type, description in registered.items():
        logger.info(f"  - {flow_type}: {description}")


# Initialize flows when this module is imported
initialize_flows()