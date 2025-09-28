"""AI orchestration service for intent classification and flow routing."""

import logging
from typing import Dict, Any, Optional

from app.schemas.flows import FlowRequest, FlowResponse, IntentClassification
from app.services.ai_client import ai_client
from app.flows.registry import flow_registry

logger = logging.getLogger(__name__)


class AIOrchestrator:
    """AI orchestration service that handles intent classification and flow routing."""

    def __init__(self):
        """Initialize orchestrator."""
        self.flow_registry = flow_registry

    async def classify_intent(
        self,
        user_input: str,
        context: Optional[Dict[str, Any]] = None
    ) -> IntentClassification:
        """Classify user intent."""
        try:
            classification_result = await ai_client.classify_intent(user_input, context)

            return IntentClassification(
                intent_type=classification_result.get("intent_type", "unknown"),
                confidence=classification_result.get("confidence", 0.0),
                parameters=classification_result.get("parameters", {})
            )
        except Exception as e:
            logger.error(f"Intent classification failed: {e}")
            return IntentClassification(
                intent_type="unknown",
                confidence=0.0,
                parameters={}
            )

    async def route_and_execute(
        self,
        intent: IntentClassification,
        user_input: str,
        context: Optional[Dict[str, Any]] = None
    ) -> FlowResponse:
        """Route intent to appropriate flow and execute."""
        try:
            # Get the flow handler
            handler = self.flow_registry.get_handler(intent.intent_type)

            if not handler:
                return FlowResponse(
                    flow_type=intent.intent_type,
                    success=False,
                    result="Sorry, I don't know how to handle that request yet.",
                    error=f"No handler found for intent: {intent.intent_type}"
                )

            # Prepare flow request
            flow_request = FlowRequest(
                flow_type=intent.intent_type,
                parameters={
                    "user_input": user_input,
                    **intent.parameters
                },
                context=context
            )

            # Execute the flow
            result = await handler.execute(flow_request)

            return FlowResponse(
                flow_type=intent.intent_type,
                success=True,
                result=result,
                metadata={
                    "confidence": intent.confidence,
                    "handler": handler.__class__.__name__
                }
            )

        except Exception as e:
            logger.error(f"Flow execution failed for {intent.intent_type}: {e}")
            return FlowResponse(
                flow_type=intent.intent_type,
                success=False,
                result="An error occurred while processing your request.",
                error=str(e)
            )

    async def handle_message(
        self,
        user_input: str,
        context: Optional[Dict[str, Any]] = None
    ) -> FlowResponse:
        """Handle a user message with full orchestration pipeline."""
        try:
            # Step 1: Classify intent
            intent = await self.classify_intent(user_input, context)

            logger.info(f"Classified intent: {intent.intent_type} (confidence: {intent.confidence})")

            # Step 2: Route and execute
            if intent.confidence < 0.3:
                # Low confidence - ask for clarification
                return FlowResponse(
                    flow_type="clarification",
                    success=True,
                    result="I'm not sure what you'd like me to do. Could you please rephrase your request? I can help with:\n• Summarizing web pages\n• Organizing tabs\n• Setting reminders\n• General questions",
                    metadata={"confidence": intent.confidence}
                )

            return await self.route_and_execute(intent, user_input, context)

        except Exception as e:
            logger.error(f"Message handling failed: {e}")
            return FlowResponse(
                flow_type="error",
                success=False,
                result="I encountered an error while processing your request. Please try again.",
                error=str(e)
            )


# Global orchestrator instance
orchestrator = AIOrchestrator()