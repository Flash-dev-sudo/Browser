"""Tabs management API endpoints."""

import logging
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_async_db
from app.models.tab import Tab, TabGroup
from app.schemas.common import BaseResponse
from app.schemas.tab import (
    Tab as TabSchema,
    TabCreate,
    TabGroup as TabGroupSchema,
    TabGroupCreate,
    TabUpdate,
)

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/", response_model=List[TabSchema])
async def get_tabs(
    group_id: Optional[int] = None,
    limit: int = 100,
    offset: int = 0,
    db: AsyncSession = Depends(get_async_db)
):
    """Get tabs, optionally filtered by group."""
    try:
        query = select(Tab)

        if group_id is not None:
            query = query.where(Tab.group_id == group_id)

        result = await db.execute(
            query.limit(limit).offset(offset)
        )
        tabs = result.scalars().all()

        return tabs

    except Exception as e:
        logger.error(f"Failed to get tabs: {e}")
        raise HTTPException(status_code=500, detail="Failed to get tabs")


@router.get("/{tab_id}", response_model=TabSchema)
async def get_tab(
    tab_id: int,
    db: AsyncSession = Depends(get_async_db)
):
    """Get a specific tab by ID."""
    try:
        result = await db.execute(
            select(Tab).where(Tab.id == tab_id)
        )
        tab = result.scalar_one_or_none()

        if not tab:
            raise HTTPException(status_code=404, detail="Tab not found")

        return tab

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get tab {tab_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to get tab")


@router.post("/", response_model=TabSchema)
async def create_tab(
    tab_data: TabCreate,
    db: AsyncSession = Depends(get_async_db)
):
    """Create a new tab."""
    try:
        # Extract domain from URL
        from urllib.parse import urlparse
        parsed_url = urlparse(tab_data.url)
        domain = parsed_url.netloc

        tab_dict = tab_data.model_dump()
        tab_dict["domain"] = domain

        tab = Tab(**tab_dict)
        db.add(tab)
        await db.commit()
        await db.refresh(tab)

        return tab

    except Exception as e:
        logger.error(f"Failed to create tab: {e}")
        raise HTTPException(status_code=500, detail="Failed to create tab")


@router.put("/{tab_id}", response_model=TabSchema)
async def update_tab(
    tab_id: int,
    tab_update: TabUpdate,
    db: AsyncSession = Depends(get_async_db)
):
    """Update a tab."""
    try:
        result = await db.execute(
            select(Tab).where(Tab.id == tab_id)
        )
        tab = result.scalar_one_or_none()

        if not tab:
            raise HTTPException(status_code=404, detail="Tab not found")

        # Update fields
        update_data = tab_update.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(tab, field, value)

        await db.commit()
        await db.refresh(tab)

        return tab

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to update tab {tab_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to update tab")


@router.delete("/{tab_id}")
async def delete_tab(
    tab_id: int,
    db: AsyncSession = Depends(get_async_db)
):
    """Delete a tab."""
    try:
        result = await db.execute(
            select(Tab).where(Tab.id == tab_id)
        )
        tab = result.scalar_one_or_none()

        if not tab:
            raise HTTPException(status_code=404, detail="Tab not found")

        await db.delete(tab)
        await db.commit()

        return BaseResponse(
            success=True,
            message="Tab deleted successfully"
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to delete tab {tab_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete tab")


# Tab Groups endpoints

@router.get("/groups/", response_model=List[TabGroupSchema])
async def get_tab_groups(
    limit: int = 50,
    offset: int = 0,
    db: AsyncSession = Depends(get_async_db)
):
    """Get all tab groups."""
    try:
        result = await db.execute(
            select(TabGroup).limit(limit).offset(offset)
        )
        groups = result.scalars().all()

        return groups

    except Exception as e:
        logger.error(f"Failed to get tab groups: {e}")
        raise HTTPException(status_code=500, detail="Failed to get tab groups")


@router.post("/groups/", response_model=TabGroupSchema)
async def create_tab_group(
    group_data: TabGroupCreate,
    db: AsyncSession = Depends(get_async_db)
):
    """Create a new tab group."""
    try:
        group = TabGroup(**group_data.model_dump())
        db.add(group)
        await db.commit()
        await db.refresh(group)

        return group

    except Exception as e:
        logger.error(f"Failed to create tab group: {e}")
        raise HTTPException(status_code=500, detail="Failed to create tab group")


@router.delete("/groups/{group_id}")
async def delete_tab_group(
    group_id: int,
    move_tabs_to_ungrouped: bool = True,
    db: AsyncSession = Depends(get_async_db)
):
    """Delete a tab group."""
    try:
        result = await db.execute(
            select(TabGroup).where(TabGroup.id == group_id)
        )
        group = result.scalar_one_or_none()

        if not group:
            raise HTTPException(status_code=404, detail="Tab group not found")

        if move_tabs_to_ungrouped:
            # Move all tabs in this group to ungrouped
            result = await db.execute(
                select(Tab).where(Tab.group_id == group_id)
            )
            tabs = result.scalars().all()

            for tab in tabs:
                tab.group_id = None

        await db.delete(group)
        await db.commit()

        return BaseResponse(
            success=True,
            message="Tab group deleted successfully"
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to delete tab group {group_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete tab group")


@router.post("/{tab_id}/group/{group_id}")
async def assign_tab_to_group(
    tab_id: int,
    group_id: int,
    db: AsyncSession = Depends(get_async_db)
):
    """Assign a tab to a group."""
    try:
        # Check if tab exists
        result = await db.execute(
            select(Tab).where(Tab.id == tab_id)
        )
        tab = result.scalar_one_or_none()

        if not tab:
            raise HTTPException(status_code=404, detail="Tab not found")

        # Check if group exists
        result = await db.execute(
            select(TabGroup).where(TabGroup.id == group_id)
        )
        group = result.scalar_one_or_none()

        if not group:
            raise HTTPException(status_code=404, detail="Tab group not found")

        # Assign tab to group
        tab.group_id = group_id
        await db.commit()

        return BaseResponse(
            success=True,
            message=f"Tab assigned to group '{group.name}'"
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to assign tab {tab_id} to group {group_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to assign tab to group")


@router.delete("/{tab_id}/group")
async def remove_tab_from_group(
    tab_id: int,
    db: AsyncSession = Depends(get_async_db)
):
    """Remove a tab from its group (make it ungrouped)."""
    try:
        result = await db.execute(
            select(Tab).where(Tab.id == tab_id)
        )
        tab = result.scalar_one_or_none()

        if not tab:
            raise HTTPException(status_code=404, detail="Tab not found")

        tab.group_id = None
        await db.commit()

        return BaseResponse(
            success=True,
            message="Tab removed from group"
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to remove tab {tab_id} from group: {e}")
        raise HTTPException(status_code=500, detail="Failed to remove tab from group")