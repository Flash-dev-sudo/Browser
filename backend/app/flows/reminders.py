"""Simple reminders flow implementation."""

import logging
from datetime import datetime
from typing import Any, Dict

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import AsyncSessionLocal
from app.flows.base import BaseFlowHandler
from app.models.reminder import Reminder
from app.schemas.flows import FlowRequest
from app.services.scheduler import scheduler_service

logger = logging.getLogger(__name__)


class ReminderHandler(BaseFlowHandler):
    """Handler for simple reminders flow."""

    @property
    def flow_type(self) -> str:
        return "set_reminder"

    @property
    def description(self) -> str:
        return "Creates and schedules simple reminders with local notifications"

    async def execute(self, request: FlowRequest) -> str:
        """Execute reminder creation."""
        if not self.validate_request(request):
            raise ValueError(f"Invalid request for {self.flow_type}")

        try:
            # Extract parameters
            parameters = request.parameters
            context = request.context or {}

            # Get reminder details
            title = self._extract_reminder_title(parameters)
            time_expression = self._extract_time_expression(parameters)
            description = parameters.get("description")

            # Parse the time expression
            remind_at = scheduler_service.parse_time_expression(time_expression)

            if not remind_at:
                return "Sorry, I couldn't understand when you want to be reminded. Please try again with a clearer time like 'in 30 minutes' or 'tomorrow'."

            # Get context information
            page_context = context.get("page_context", {})
            page_url = page_context.get("url")
            page_title = page_context.get("title")
            session_id = context.get("session_id")

            # Create reminder in database
            async with AsyncSessionLocal() as db:
                reminder = Reminder(
                    title=title,
                    description=description,
                    remind_at=remind_at,
                    page_url=page_url,
                    page_title=page_title,
                    session_id=session_id
                )

                db.add(reminder)
                await db.commit()
                await db.refresh(reminder)

                # Schedule the reminder
                await scheduler_service.schedule_reminder(reminder.id, remind_at)

                return f"✓ Reminder set: '{title}' for {self._format_remind_time(remind_at)}"

        except Exception as e:
            logger.error(f"Reminder creation failed: {e}")
            return f"Sorry, I couldn't create your reminder: {str(e)}"

    def _extract_reminder_title(self, parameters: Dict[str, Any]) -> str:
        """Extract reminder title from parameters."""
        title = parameters.get("title")
        if title:
            return title

        # Try to extract from user input
        user_input = parameters.get("user_input", "")

        # Simple extraction: remove common reminder phrases
        title = user_input.lower()
        for phrase in ["remind me to", "remind me", "reminder to", "set a reminder"]:
            title = title.replace(phrase, "").strip()

        # Remove time expressions
        for time_word in ["in", "at", "tomorrow", "tonight", "morning", "afternoon", "evening"]:
            if f" {time_word} " in title:
                title = title.split(f" {time_word} ")[0].strip()
                break

        return title.strip() or "Reminder"

    def _extract_time_expression(self, parameters: Dict[str, Any]) -> str:
        """Extract time expression from parameters."""
        time_expr = parameters.get("time", parameters.get("remind_in", ""))
        if time_expr:
            return time_expr

        # Try to extract from user input
        user_input = parameters.get("user_input", "")

        # Look for time patterns
        words = user_input.lower().split()
        time_indicators = ["in", "at", "tomorrow", "tonight", "morning", "afternoon", "evening"]

        for i, word in enumerate(words):
            if word in time_indicators:
                # Take the rest of the sentence as time expression
                time_expr = " ".join(words[i:])
                return time_expr

        # Default
        return "in 5 minutes"

    def _format_remind_time(self, remind_at: datetime) -> str:
        """Format reminder time for user display."""
        now = datetime.utcnow()
        diff = remind_at - now

        if diff.days > 0:
            return f"{diff.days} day{'s' if diff.days > 1 else ''} from now"
        elif diff.seconds > 3600:
            hours = diff.seconds // 3600
            return f"{hours} hour{'s' if hours > 1 else ''} from now"
        elif diff.seconds > 60:
            minutes = diff.seconds // 60
            return f"{minutes} minute{'s' if minutes > 1 else ''} from now"
        else:
            return "in less than a minute"