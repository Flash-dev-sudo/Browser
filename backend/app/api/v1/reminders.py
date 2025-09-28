"""Reminders API endpoints."""

import logging
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_async_db
from app.models.reminder import Reminder
from app.schemas.common import BaseResponse
from app.schemas.reminder import (
    Reminder as ReminderSchema,
    ReminderCreate,
    ReminderUpdate,
)
from app.services.scheduler import scheduler_service

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/", response_model=List[ReminderSchema])
async def get_reminders(
    active_only: bool = True,
    limit: int = 50,
    offset: int = 0,
    db: AsyncSession = Depends(get_async_db)
):
    """Get reminders, optionally filtering for active ones only."""
    try:
        query = select(Reminder)

        if active_only:
            query = query.where(
                Reminder.is_completed == False,
                Reminder.is_cancelled == False
            )

        result = await db.execute(
            query.limit(limit).offset(offset)
        )
        reminders = result.scalars().all()

        return reminders

    except Exception as e:
        logger.error(f"Failed to get reminders: {e}")
        raise HTTPException(status_code=500, detail="Failed to get reminders")


@router.get("/{reminder_id}", response_model=ReminderSchema)
async def get_reminder(
    reminder_id: int,
    db: AsyncSession = Depends(get_async_db)
):
    """Get a specific reminder by ID."""
    try:
        result = await db.execute(
            select(Reminder).where(Reminder.id == reminder_id)
        )
        reminder = result.scalar_one_or_none()

        if not reminder:
            raise HTTPException(status_code=404, detail="Reminder not found")

        return reminder

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get reminder {reminder_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to get reminder")


@router.post("/", response_model=ReminderSchema)
async def create_reminder(
    reminder_data: ReminderCreate,
    db: AsyncSession = Depends(get_async_db)
):
    """Create a new reminder."""
    try:
        reminder = Reminder(**reminder_data.model_dump())
        db.add(reminder)
        await db.commit()
        await db.refresh(reminder)

        # Schedule the reminder
        await scheduler_service.schedule_reminder(reminder.id, reminder.remind_at)

        return reminder

    except Exception as e:
        logger.error(f"Failed to create reminder: {e}")
        raise HTTPException(status_code=500, detail="Failed to create reminder")


@router.put("/{reminder_id}", response_model=ReminderSchema)
async def update_reminder(
    reminder_id: int,
    reminder_update: ReminderUpdate,
    db: AsyncSession = Depends(get_async_db)
):
    """Update a reminder."""
    try:
        result = await db.execute(
            select(Reminder).where(Reminder.id == reminder_id)
        )
        reminder = result.scalar_one_or_none()

        if not reminder:
            raise HTTPException(status_code=404, detail="Reminder not found")

        # Update fields
        update_data = reminder_update.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(reminder, field, value)

        await db.commit()
        await db.refresh(reminder)

        # Reschedule if reminder time changed and not completed/cancelled
        if (reminder_update.remind_at is not None and
            reminder.is_active):
            await scheduler_service.schedule_reminder(reminder.id, reminder.remind_at)
        elif reminder.is_completed or reminder.is_cancelled:
            await scheduler_service.cancel_reminder(reminder.id)

        return reminder

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to update reminder {reminder_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to update reminder")


@router.delete("/{reminder_id}")
async def delete_reminder(
    reminder_id: int,
    db: AsyncSession = Depends(get_async_db)
):
    """Delete a reminder."""
    try:
        result = await db.execute(
            select(Reminder).where(Reminder.id == reminder_id)
        )
        reminder = result.scalar_one_or_none()

        if not reminder:
            raise HTTPException(status_code=404, detail="Reminder not found")

        # Cancel scheduled job
        await scheduler_service.cancel_reminder(reminder.id)

        await db.delete(reminder)
        await db.commit()

        return BaseResponse(
            success=True,
            message="Reminder deleted successfully"
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to delete reminder {reminder_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete reminder")


@router.post("/{reminder_id}/complete")
async def complete_reminder(
    reminder_id: int,
    db: AsyncSession = Depends(get_async_db)
):
    """Mark a reminder as completed."""
    try:
        result = await db.execute(
            select(Reminder).where(Reminder.id == reminder_id)
        )
        reminder = result.scalar_one_or_none()

        if not reminder:
            raise HTTPException(status_code=404, detail="Reminder not found")

        reminder.is_completed = True
        await db.commit()

        # Cancel scheduled job
        await scheduler_service.cancel_reminder(reminder.id)

        return BaseResponse(
            success=True,
            message="Reminder marked as completed"
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to complete reminder {reminder_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to complete reminder")


@router.post("/{reminder_id}/cancel")
async def cancel_reminder(
    reminder_id: int,
    db: AsyncSession = Depends(get_async_db)
):
    """Cancel a reminder."""
    try:
        result = await db.execute(
            select(Reminder).where(Reminder.id == reminder_id)
        )
        reminder = result.scalar_one_or_none()

        if not reminder:
            raise HTTPException(status_code=404, detail="Reminder not found")

        reminder.is_cancelled = True
        await db.commit()

        # Cancel scheduled job
        await scheduler_service.cancel_reminder(reminder.id)

        return BaseResponse(
            success=True,
            message="Reminder cancelled"
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to cancel reminder {reminder_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to cancel reminder")