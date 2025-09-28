"""Simple test script to verify backend setup."""

import asyncio
import sys
import os

# Add the app directory to Python path
sys.path.append(os.path.join(os.path.dirname(__file__)))

from app.core.config import settings
from app.flows.registry import flow_registry
from app.services.orchestrator import orchestrator

# Import to initialize flows
import app.flows.init_flows


async def test_backend_setup():
    """Test basic backend functionality."""
    print("🧪 Testing AI Browser Backend Setup")
    print("=" * 50)

    # Test 1: Configuration
    print(f"✅ Configuration loaded")
    print(f"   - Debug mode: {settings.DEBUG}")
    print(f"   - Host: {settings.HOST}:{settings.PORT}")
    print(f"   - AI Model: {settings.AI_MODEL}")
    print(f"   - OpenAI Key configured: {'Yes' if settings.OPENAI_API_KEY else 'No'}")

    # Test 2: Flow Registry
    flows = flow_registry.list_handlers()
    print(f"\n✅ Flow Registry ({len(flows)} flows)")
    for flow_type, description in flows.items():
        print(f"   - {flow_type}: {description}")

    # Test 3: Intent Classification (mock test)
    print(f"\n✅ Testing Intent Classification")
    test_messages = [
        "Summarize this page",
        "Organize my tabs",
        "Remind me to call mom in 30 minutes",
        "What's the weather like?",
    ]

    for message in test_messages:
        try:
            intent = await orchestrator.classify_intent(message)
            print(f"   - '{message}' -> {intent.intent_type} ({intent.confidence:.2f})")
        except Exception as e:
            print(f"   - '{message}' -> Error: {e}")

    print(f"\n✅ Backend setup test complete!")
    print("\n🚀 Ready to start server with: python run.py")


if __name__ == "__main__":
    asyncio.run(test_backend_setup())