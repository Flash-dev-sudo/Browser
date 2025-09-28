"""Tab auto-grouping flow implementation."""

import logging
from datetime import datetime
from typing import Any, Dict, List

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import AsyncSessionLocal
from app.flows.base import BaseFlowHandler
from app.models.tab import Tab, TabGroup
from app.schemas.flows import FlowRequest, TabGroupingResponse
from app.services.ai_client import ai_client

logger = logging.getLogger(__name__)


class TabGroupingHandler(BaseFlowHandler):
    """Handler for tab auto-grouping flow."""

    @property
    def flow_type(self) -> str:
        return "organize_tabs"

    @property
    def description(self) -> str:
        return "Automatically groups browser tabs by topic and theme"

    async def execute(self, request: FlowRequest) -> str:
        """Execute tab grouping."""
        if not self.validate_request(request):
            raise ValueError(f"Invalid request for {self.flow_type}")

        try:
            async with AsyncSessionLocal() as db:
                # Get all tabs from database
                tabs = await self._get_all_tabs(db)

                if not tabs:
                    return "No tabs found to organize."

                if len(tabs) < 2:
                    return "Need at least 2 tabs to create groups."

                # Prepare tab data for AI classification
                tabs_data = []
                for tab in tabs:
                    tabs_data.append({
                        "id": tab.id,
                        "title": tab.title,
                        "url": tab.url,
                        "domain": tab.domain,
                        "description": tab.description,
                        "topic_category": tab.topic_category
                    })

                # Get existing groups
                existing_groups = await self._get_existing_groups(db)

                # Classify tabs using AI
                classification_result = await ai_client.classify_tabs(tabs_data)

                # Process the results and create/update groups
                created_groups, updated_tabs = await self._process_grouping_results(
                    db, tabs, classification_result
                )

                await db.commit()

                # Prepare response
                response_message = f"Successfully organized {len(tabs)} tabs.\n"
                if created_groups:
                    response_message += f"Created {len(created_groups)} new groups:\n"
                    for group in created_groups:
                        tab_count = len([t for t in updated_tabs if t.group_id == group.id])
                        response_message += f"• {group.name}: {tab_count} tabs\n"

                ungrouped_count = len([t for t in updated_tabs if t.group_id is None])
                if ungrouped_count > 0:
                    response_message += f"• {ungrouped_count} tabs remain ungrouped"

                return response_message.strip()

        except Exception as e:
            logger.error(f"Tab grouping failed: {e}")
            return f"Tab grouping failed: {str(e)}"

    async def _get_all_tabs(self, db: AsyncSession) -> List[Tab]:
        """Get all tabs from database."""
        result = await db.execute(select(Tab))
        return result.scalars().all()

    async def _get_existing_groups(self, db: AsyncSession) -> List[TabGroup]:
        """Get existing tab groups."""
        result = await db.execute(select(TabGroup))
        return result.scalars().all()

    async def _process_grouping_results(
        self,
        db: AsyncSession,
        tabs: List[Tab],
        classification_result: Dict[str, Any]
    ) -> tuple[List[TabGroup], List[Tab]]:
        """Process AI classification results and create/update groups."""
        created_groups = []
        updated_tabs = []

        # Create new groups
        groups_data = classification_result.get("groups", [])
        for group_data in groups_data:
            # Create new group
            new_group = TabGroup(
                name=group_data.get("name", "Unnamed Group"),
                description=group_data.get("description"),
                color=group_data.get("color", "blue")
            )
            db.add(new_group)
            await db.flush()  # Get the ID
            created_groups.append(new_group)

            # Assign tabs to this group
            tab_indices = group_data.get("tab_indices", [])
            for tab_index in tab_indices:
                if 0 <= tab_index < len(tabs):
                    tab = tabs[tab_index]
                    tab.group_id = new_group.id
                    tab.updated_at = datetime.utcnow()
                    updated_tabs.append(tab)

        # Handle ungrouped tabs
        ungrouped_indices = classification_result.get("ungrouped_tabs", [])
        for tab_index in ungrouped_indices:
            if 0 <= tab_index < len(tabs):
                tab = tabs[tab_index]
                tab.group_id = None
                tab.updated_at = datetime.utcnow()
                updated_tabs.append(tab)

        return created_groups, updated_tabs