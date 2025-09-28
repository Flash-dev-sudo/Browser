"""Page summarization flow implementation."""

import logging
from typing import Any, Dict, Optional

from app.flows.base import BaseFlowHandler
from app.schemas.flows import FlowRequest, PageSummarizationResponse
from app.services.ai_client import ai_client

logger = logging.getLogger(__name__)


class PageSummarizationHandler(BaseFlowHandler):
    """Handler for page summarization flow."""

    @property
    def flow_type(self) -> str:
        return "summarize_page"

    @property
    def description(self) -> str:
        return "Summarizes web page content into key points and overview"

    async def execute(self, request: FlowRequest) -> PageSummarizationResponse:
        """Execute page summarization."""
        if not self.validate_request(request):
            raise ValueError(f"Invalid request for {self.flow_type}")

        # Extract parameters
        parameters = request.parameters
        context = request.context or {}

        # Get page content from context or parameters
        content = self._get_page_content(parameters, context)
        title = self._get_page_title(parameters, context)
        url = self._get_page_url(parameters, context)

        if not content:
            return PageSummarizationResponse(
                summary="Unable to summarize - no page content available",
                key_points=[],
                word_count=0
            )

        try:
            # Generate summary using AI
            summary_result = await ai_client.generate_summary(content, title)

            return PageSummarizationResponse(
                summary=summary_result.get("summary", "Summary generation failed"),
                key_points=summary_result.get("key_points", []),
                word_count=summary_result.get("word_count", len(content.split()))
            )

        except Exception as e:
            logger.error(f"Page summarization failed: {e}")
            return PageSummarizationResponse(
                summary=f"Summarization failed: {str(e)}",
                key_points=[],
                word_count=len(content.split()) if content else 0
            )

    def _get_page_content(self, parameters: Dict[str, Any], context: Dict[str, Any]) -> Optional[str]:
        """Extract page content from parameters or context."""
        # Try parameters first
        content = parameters.get("content")
        if content:
            return content

        # Try context
        page_context = context.get("page_context", {})
        content = page_context.get("content") or page_context.get("text")
        if content:
            return content

        # Fallback to mock content for demo
        return "No page content available for summarization. Please ensure the browser extension is providing page content."

    def _get_page_title(self, parameters: Dict[str, Any], context: Dict[str, Any]) -> Optional[str]:
        """Extract page title from parameters or context."""
        title = parameters.get("title")
        if title:
            return title

        page_context = context.get("page_context", {})
        return page_context.get("title")

    def _get_page_url(self, parameters: Dict[str, Any], context: Dict[str, Any]) -> Optional[str]:
        """Extract page URL from parameters or context."""
        url = parameters.get("url")
        if url:
            return url

        page_context = context.get("page_context", {})
        return page_context.get("url")