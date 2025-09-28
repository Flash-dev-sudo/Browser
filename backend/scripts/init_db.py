#!/usr/bin/env python3
"""Database initialization script."""

import asyncio
import sys
import os

# Add the app directory to Python path
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

from app.core.database import init_db

async def main():
    """Initialize the database."""
    print("🗄️  Initializing AI Browser Database")
    print("=" * 40)

    try:
        await init_db()
        print("✅ Database initialized successfully!")
        print("   Tables created:")
        print("   - chat_sessions")
        print("   - chat_messages")
        print("   - reminders")
        print("   - tab_groups")
        print("   - tabs")
    except Exception as e:
        print(f"❌ Database initialization failed: {e}")
        sys.exit(1)

if __name__ == "__main__":
    asyncio.run(main())