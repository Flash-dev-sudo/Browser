"""AI flows API endpoints."""

import logging
from typing import Dict, List

from fastapi import APIRouter, HTTPException

from app.flows.registry import flow_registry
from app.schemas.common import BaseResponse
from app.schemas.flows import FlowRequest, FlowResponse
from app.services.orchestrator import orchestrator

# Import flow initialization to ensure handlers are registered
import app.flows.init_flows  # noqa

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/", response_model=Dict[str, str])
async def list_available_flows():
    """List all available AI flows."""
    try:
        flows = flow_registry.list_handlers()
        return flows
    except Exception as e:
        logger.error(f"Failed to list flows: {e}")
        raise HTTPException(status_code=500, detail="Failed to list flows")


@router.post("/execute", response_model=FlowResponse)
async def execute_flow(request: FlowRequest):
    """Execute a specific AI flow."""
    try:
        handler = flow_registry.get_handler(request.flow_type)

        if not handler:
            raise HTTPException(
                status_code=404,
                detail=f"Flow type '{request.flow_type}' not found"
            )

        result = await handler.execute(request)

        return FlowResponse(
            flow_type=request.flow_type,
            success=True,
            result=result,
            metadata={"handler": handler.__class__.__name__}
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to execute flow {request.flow_type}: {e}")
        raise HTTPException(status_code=500, detail=f"Flow execution failed: {str(e)}")


@router.post("/classify", response_model=Dict[str, any])
async def classify_intent(
    user_input: str,
    context: Dict[str, any] = None
):
    """Classify user intent without executing a flow."""
    try:
        intent = await orchestrator.classify_intent(user_input, context)
        return {
            "intent_type": intent.intent_type,
            "confidence": intent.confidence,
            "parameters": intent.parameters
        }
    except Exception as e:
        logger.error(f"Failed to classify intent: {e}")
        raise HTTPException(status_code=500, detail="Intent classification failed")


@router.get("/health")
async def flows_health_check():
    """Check the health of the flows system."""
    try:
        flows = flow_registry.list_handlers()
        return BaseResponse(
            success=True,
            message="Flows system is healthy",
            data={
                "registered_flows": len(flows),
                "available_flows": list(flows.keys())
            }
        )
    except Exception as e:
        logger.error(f"Flows health check failed: {e}")
        raise HTTPException(status_code=500, detail="Flows system unhealthy")