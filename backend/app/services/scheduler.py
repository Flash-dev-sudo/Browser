"""Scheduler service for managing reminders and background tasks."""

import logging
from datetime import datetime, timedelta
from typing import Optional

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.date import DateTrigger
from sqlalchemy import select

from app.core.database import AsyncSessionLocal
from app.models.reminder import Reminder

logger = logging.getLogger(__name__)


class SchedulerService:
    """Service for managing scheduled tasks and reminders."""

    def __init__(self):
        """Initialize scheduler service."""
        self.scheduler = AsyncIOScheduler()
        self.is_running = False

    def start(self):
        """Start the scheduler."""
        if not self.is_running:
            self.scheduler.start()
            self.is_running = True
            logger.info("Scheduler service started")

    def shutdown(self):
        """Shutdown the scheduler."""
        if self.is_running:
            self.scheduler.shutdown(wait=False)
            self.is_running = False
            logger.info("Scheduler service stopped")

    async def schedule_reminder(self, reminder_id: int, remind_at: datetime) -> str:
        """Schedule a reminder notification."""
        job_id = f"reminder_{reminder_id}"

        # Remove existing job if it exists
        if self.scheduler.get_job(job_id):
            self.scheduler.remove_job(job_id)

        # Schedule new job
        self.scheduler.add_job(
            func=self._trigger_reminder,
            trigger=DateTrigger(run_date=remind_at),
            args=[reminder_id],
            id=job_id,
            replace_existing=True
        )

        logger.info(f"Scheduled reminder {reminder_id} for {remind_at}")
        return job_id

    async def cancel_reminder(self, reminder_id: int) -> bool:
        """Cancel a scheduled reminder."""
        job_id = f"reminder_{reminder_id}"
        try:
            self.scheduler.remove_job(job_id)
            logger.info(f"Cancelled reminder {reminder_id}")
            return True
        except Exception as e:
            logger.warning(f"Failed to cancel reminder {reminder_id}: {e}")
            return False

    async def _trigger_reminder(self, reminder_id: int):
        """Trigger a reminder notification."""
        try:
            async with AsyncSessionLocal() as db:
                # Get the reminder
                result = await db.execute(select(Reminder).where(Reminder.id == reminder_id))
                reminder = result.scalar_one_or_none()

                if not reminder:
                    logger.warning(f"Reminder {reminder_id} not found")
                    return

                if reminder.is_completed or reminder.is_cancelled:
                    logger.info(f"Reminder {reminder_id} already completed/cancelled")
                    return

                # Mark as notified
                reminder.notified_at = datetime.utcnow()
                await db.commit()

                # Log the notification (in a real app, this would send a notification)
                logger.info(f"Reminder triggered: {reminder.title}")

                # TODO: Implement actual notification system
                # This could be:
                # - WebSocket push to browser
                # - System notification
                # - Email notification
                # - etc.

        except Exception as e:
            logger.error(f"Failed to trigger reminder {reminder_id}: {e}")

    def parse_time_expression(self, time_expr: str) -> Optional[datetime]:
        """Parse natural language time expressions."""
        time_expr = time_expr.lower().strip()
        now = datetime.utcnow()

        try:
            # Handle "in X minutes/hours/days"
            if time_expr.startswith("in "):
                time_expr = time_expr[3:]

                if "minute" in time_expr:
                    minutes = int(''.join(filter(str.isdigit, time_expr.split("minute")[0])))
                    return now + timedelta(minutes=minutes)

                elif "hour" in time_expr:
                    hours = int(''.join(filter(str.isdigit, time_expr.split("hour")[0])))
                    return now + timedelta(hours=hours)

                elif "day" in time_expr:
                    days = int(''.join(filter(str.isdigit, time_expr.split("day")[0])))
                    return now + timedelta(days=days)

                elif "week" in time_expr:
                    weeks = int(''.join(filter(str.isdigit, time_expr.split("week")[0])))
                    return now + timedelta(weeks=weeks)

            # Handle specific times
            elif "tomorrow" in time_expr:
                return now + timedelta(days=1)

            elif "tonight" in time_expr:
                return now.replace(hour=20, minute=0, second=0, microsecond=0)

            elif "morning" in time_expr:
                tomorrow = now + timedelta(days=1)
                return tomorrow.replace(hour=9, minute=0, second=0, microsecond=0)

            # Default: 5 minutes from now
            else:
                logger.warning(f"Could not parse time expression: {time_expr}, defaulting to 5 minutes")
                return now + timedelta(minutes=5)

        except Exception as e:
            logger.error(f"Error parsing time expression '{time_expr}': {e}")
            return now + timedelta(minutes=5)


# Global scheduler service instance
scheduler_service = SchedulerService()