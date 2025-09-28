"""AI client service for OpenAI integration."""

import logging
from typing import Dict, List, Optional

import openai
from openai import AsyncOpenAI

from app.core.config import settings

logger = logging.getLogger(__name__)


class AIClient:
    """OpenAI API client wrapper."""

    def __init__(self):
        """Initialize AI client."""
        self.client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY) if settings.OPENAI_API_KEY else None
        self.model = settings.AI_MODEL
        self.temperature = settings.AI_TEMPERATURE
        self.max_tokens = settings.AI_MAX_TOKENS

    async def chat_completion(
        self,
        messages: List[Dict[str, str]],
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
        **kwargs
    ) -> str:
        """Get chat completion from AI model."""
        if not self.client:
            logger.warning("OpenAI API key not configured, returning mock response")
            return "AI response unavailable - please configure OpenAI API key"

        try:
            response = await self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                temperature=temperature or self.temperature,
                max_tokens=max_tokens or self.max_tokens,
                **kwargs
            )
            return response.choices[0].message.content.strip()
        except Exception as e:
            logger.error(f"AI completion error: {e}")
            raise

    async def classify_intent(self, user_input: str, context: Optional[Dict] = None) -> Dict:
        """Classify user intent from input."""
        system_prompt = """You are an intent classifier for an AI browser assistant.
Classify the user's intent into one of these categories:

1. "summarize_page" - User wants to summarize the current webpage
2. "organize_tabs" - User wants to auto-group/organize their tabs
3. "set_reminder" - User wants to set a reminder
4. "general_chat" - General conversation or questions
5. "unknown" - Intent is unclear

Return your response as JSON with these fields:
- intent_type: the category from above
- confidence: float between 0 and 1
- parameters: dict with any extracted parameters

Examples:
- "Summarize this page" -> {"intent_type": "summarize_page", "confidence": 0.95, "parameters": {}}
- "Remind me to call mom in 2 hours" -> {"intent_type": "set_reminder", "confidence": 0.9, "parameters": {"title": "call mom", "time": "2 hours"}}
- "Organize my tabs" -> {"intent_type": "organize_tabs", "confidence": 0.9, "parameters": {}}
"""

        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_input}
        ]

        if context:
            messages.insert(1, {
                "role": "system",
                "content": f"Context: {context}"
            })

        try:
            response = await self.chat_completion(messages, temperature=0.3)
            # Try to parse JSON response
            import json
            return json.loads(response)
        except json.JSONDecodeError:
            logger.warning(f"Failed to parse intent classification JSON: {response}")
            return {
                "intent_type": "unknown",
                "confidence": 0.0,
                "parameters": {}
            }
        except Exception as e:
            logger.error(f"Intent classification error: {e}")
            return {
                "intent_type": "unknown",
                "confidence": 0.0,
                "parameters": {}
            }

    async def generate_summary(self, content: str, title: Optional[str] = None) -> Dict:
        """Generate a page summary."""
        system_prompt = """You are a helpful assistant that creates concise, informative summaries of web content.
Create a bullet-point summary of the key information and main points.

Return your response as JSON with these fields:
- summary: A concise paragraph summary
- key_points: Array of 3-5 main bullet points
- word_count: Approximate word count of original content
"""

        content_preview = content[:3000]  # Limit content length

        user_prompt = f"""Content to summarize:
Title: {title or 'No title'}
Content: {content_preview}
"""

        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ]

        try:
            response = await self.chat_completion(messages, temperature=0.5)
            import json
            return json.loads(response)
        except Exception as e:
            logger.error(f"Summary generation error: {e}")
            return {
                "summary": "Summary generation failed",
                "key_points": [],
                "word_count": len(content.split())
            }

    async def classify_tabs(self, tabs_data: List[Dict]) -> Dict:
        """Classify tabs into groups by topic."""
        system_prompt = """You are a tab organization assistant. Group the provided tabs by topic/theme.

Return your response as JSON with these fields:
- groups: Array of group objects with "name", "description", "color", "tab_indices"
- ungrouped_tabs: Array of tab indices that don't fit into groups

Each group should have:
- name: Short descriptive name
- description: Brief explanation of the group theme
- color: Suggested color (blue, green, red, purple, orange, yellow, gray)
- tab_indices: Array of tab indices (0-based) that belong to this group

Only create groups if there are at least 2 tabs that clearly belong together.
"""

        tabs_summary = []
        for i, tab in enumerate(tabs_data):
            tabs_summary.append(f"{i}: {tab.get('title', 'Untitled')} - {tab.get('url', 'No URL')}")

        user_prompt = f"Tabs to organize:\n" + "\n".join(tabs_summary)

        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ]

        try:
            response = await self.chat_completion(messages, temperature=0.3)
            import json
            return json.loads(response)
        except Exception as e:
            logger.error(f"Tab classification error: {e}")
            return {
                "groups": [],
                "ungrouped_tabs": list(range(len(tabs_data)))
            }


# Global AI client instance
ai_client = AIClient()