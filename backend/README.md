# AI Browser Backend

Backend API for the AI-first consumer browser with orchestration and flow management.

## Features

### AI Orchestration (Epic 5)
- **Intent Classification**: Automatically classifies user intents into actionable flows
- **Router System**: Routes intents to appropriate handlers with error handling and fallbacks
- **Flow Registry**: Modular system for registering and managing AI flow handlers

### AI Flows v0 (Epic 4)
- **Page Summarization**: Summarizes web page content into key points and overview
- **Tab Auto-grouping**: Automatically organizes tabs by topic and theme
- **Simple Reminders**: Creates and schedules local reminders with natural language parsing

### Chat Dock API
- **Session Management**: Persistent chat sessions with message history
- **Context Injection**: Includes current page metadata in conversations
- **Real-time Processing**: Immediate AI response processing through orchestrator

### Local Storage/Persistence
- **SQLite Database**: Local-first MVP storage with SQLAlchemy
- **Session Storage**: Chat history and conversation context
- **Reminder Scheduling**: APScheduler for local reminder notifications
- **Tab Management**: Tab metadata and grouping information

## Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Frontend      │    │   API Layer      │    │  AI Services    │
│   (Browser)     │◄──►│   (FastAPI)      │◄──►│  (OpenAI)       │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                │
                       ┌────────▼─────────┐
                       │   Orchestrator   │
                       └────────┬─────────┘
                                │
                       ┌────────▼─────────┐
                       │  Flow Registry   │
                       └────────┬─────────┘
                                │
                    ┌───────────┼───────────┐
                    │           │           │
              ┌─────▼─────┐ ┌──▼────┐ ┌───▼─────┐
              │Summarize  │ │Tabs   │ │Reminder │
              │   Flow    │ │Flow   │ │  Flow   │
              └───────────┘ └───────┘ └─────────┘
                                │
                       ┌────────▼─────────┐
                       │   Database       │
                       │   (SQLite)       │
                       └──────────────────┘
```

## Quick Start

1. **Install Dependencies**
   ```bash
   cd backend
   pip install -r requirements.txt
   ```

2. **Environment Setup**
   ```bash
   cp .env.example .env
   # Edit .env with your OpenAI API key and other settings
   ```

3. **Run Server**
   ```bash
   python run.py
   ```

4. **API Documentation**
   - Swagger UI: http://localhost:8000/docs
   - ReDoc: http://localhost:8000/redoc

## Configuration

Key environment variables in `.env`:

```env
# AI Provider
OPENAI_API_KEY=your_api_key_here
AI_MODEL=gpt-3.5-turbo

# Server
HOST=127.0.0.1
PORT=8000
DEBUG=true

# Database
DATABASE_URL=sqlite:///./ai_browser.db

# CORS
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:8080
```

## API Endpoints

### Health
- `GET /api/v1/health/` - Health check
- `GET /api/v1/health/ready` - Readiness check

### Chat Dock
- `POST /api/v1/chat/sessions` - Create chat session
- `GET /api/v1/chat/sessions/{session_id}` - Get session
- `GET /api/v1/chat/sessions/{session_id}/messages` - Get messages
- `POST /api/v1/chat/message` - Send message and get AI response
- `DELETE /api/v1/chat/sessions/{session_id}` - Delete session

### AI Flows
- `GET /api/v1/flows/` - List available flows
- `POST /api/v1/flows/execute` - Execute specific flow
- `POST /api/v1/flows/classify` - Classify intent without execution
- `GET /api/v1/flows/health` - Flows system health

### Reminders
- `GET /api/v1/reminders/` - Get reminders
- `POST /api/v1/reminders/` - Create reminder
- `PUT /api/v1/reminders/{id}` - Update reminder
- `DELETE /api/v1/reminders/{id}` - Delete reminder
- `POST /api/v1/reminders/{id}/complete` - Mark complete
- `POST /api/v1/reminders/{id}/cancel` - Cancel reminder

### Tabs
- `GET /api/v1/tabs/` - Get tabs
- `POST /api/v1/tabs/` - Create tab
- `PUT /api/v1/tabs/{id}` - Update tab
- `DELETE /api/v1/tabs/{id}` - Delete tab
- `GET /api/v1/tabs/groups/` - Get tab groups
- `POST /api/v1/tabs/groups/` - Create tab group
- `POST /api/v1/tabs/{tab_id}/group/{group_id}` - Assign tab to group

## Example Usage

### Chat Message
```bash
curl -X POST "http://localhost:8000/api/v1/chat/message" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Summarize this page",
    "session_id": "session_123",
    "page_context": {
      "url": "https://example.com",
      "title": "Example Page",
      "content": "Page content here..."
    }
  }'
```

### Create Reminder
```bash
curl -X POST "http://localhost:8000/api/v1/reminders/" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Call mom",
    "description": "Don'\''t forget to call mom",
    "remind_at": "2024-01-01T15:30:00Z"
  }'
```

### Auto-group Tabs
```bash
curl -X POST "http://localhost:8000/api/v1/flows/execute" \
  -H "Content-Type: application/json" \
  -d '{
    "flow_type": "organize_tabs",
    "parameters": {
      "user_input": "Organize my tabs"
    }
  }'
```

## Development

### Adding New Flows

1. Create handler in `app/flows/`:
   ```python
   from app.flows.base import BaseFlowHandler

   class MyFlowHandler(BaseFlowHandler):
       @property
       def flow_type(self) -> str:
           return "my_flow"

       @property
       def description(self) -> str:
           return "Description of my flow"

       async def execute(self, request: FlowRequest) -> Any:
           # Implementation here
           pass
   ```

2. Register in `app/flows/init_flows.py`:
   ```python
   from app.flows.my_flow import MyFlowHandler

   # Add to handlers list
   handlers = [
       # ... existing handlers
       MyFlowHandler(),
   ]
   ```

### Database Migrations

The app uses SQLAlchemy with automatic table creation. For production, consider using Alembic for proper migrations.

### Testing

```bash
# Install dev dependencies
pip install -e ".[dev]"

# Run tests
pytest

# Run with coverage
pytest --cov=app tests/
```

## Deployment

For production deployment:

1. Set `DEBUG=false` in environment
2. Use a proper ASGI server like Gunicorn with uvicorn workers
3. Configure proper logging and monitoring
4. Use PostgreSQL instead of SQLite for better concurrency
5. Set up proper secret management for API keys

## MVP Scope

This backend implements the core MVP functionality from Epic 4 (AI Flows v0) and Epic 5 (AI Orchestration):

- ✅ Intent classification and routing system
- ✅ Page summarization flow
- ✅ Tab auto-grouping flow
- ✅ Simple reminders flow
- ✅ Chat dock API with session management
- ✅ Local storage with SQLite
- ✅ Natural language time parsing for reminders
- ✅ RESTful API design with FastAPI

Ready for integration with the browser frontend and further development into Beta (Phase 2) features.