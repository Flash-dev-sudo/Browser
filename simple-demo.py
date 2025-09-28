#!/usr/bin/env python3
"""
Simple AI Browser Demo Server
A lightweight demonstration of the AI Browser functionality
"""

import json
import os
import asyncio
from datetime import datetime
from pathlib import Path
from http.server import HTTPServer, SimpleHTTPRequestHandler
import socketserver
import threading
import webbrowser
from urllib.parse import urlparse, parse_qs
import subprocess
import sys

class AIBrowserDemoHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(Path(__file__).parent), **kwargs)

    def do_GET(self):
        parsed_path = urlparse(self.path)

        # Handle API health check
        if parsed_path.path == '/api/v1/health':
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()

            health_data = {
                "status": "healthy",
                "timestamp": datetime.now().isoformat(),
                "version": "0.1.0",
                "services": {
                    "api": "running",
                    "demo": "running"
                }
            }
            self.wfile.write(json.dumps(health_data).encode())
            return

        # Handle API flows list
        elif parsed_path.path == '/api/v1/flows':
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()

            flows_data = {
                "flows": [
                    {
                        "id": "summarize_page",
                        "name": "Summarize Page",
                        "description": "Extract key points from web page content",
                        "status": "available"
                    },
                    {
                        "id": "organize_tabs",
                        "name": "Organize Tabs",
                        "description": "Auto-group browser tabs by topic",
                        "status": "available"
                    },
                    {
                        "id": "set_reminder",
                        "name": "Set Reminder",
                        "description": "Create smart reminders with context",
                        "status": "available"
                    }
                ]
            }
            self.wfile.write(json.dumps(flows_data).encode())
            return

        # Serve extension files
        elif parsed_path.path.startswith('/extension/'):
            file_path = parsed_path.path[1:]  # Remove leading slash
            if os.path.exists(file_path):
                super().do_GET()
            else:
                self.send_error(404)
            return

        # Serve demo page
        elif parsed_path.path == '/' or parsed_path.path == '/index.html':
            self.serve_demo_page()
            return

        # Default handling
        super().do_GET()

    def do_POST(self):
        parsed_path = urlparse(self.path)

        # Handle chat messages
        if parsed_path.path == '/api/v1/chat/message':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)

            try:
                data = json.loads(post_data.decode('utf-8'))
                message = data.get('message', '')

                # Simple response generation
                response_text = self.generate_demo_response(message)

                response_data = {
                    "response": response_text,
                    "session_id": "demo_session",
                    "timestamp": datetime.now().isoformat(),
                    "metadata": {
                        "demo_mode": True,
                        "processing_time": 0.5
                    }
                }

                self.send_response(200)
                self.send_header('Content-type', 'application/json')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(json.dumps(response_data).encode())

            except Exception as e:
                self.send_error(400, f"Bad request: {str(e)}")
            return

        # Handle flow execution
        elif parsed_path.path == '/api/v1/flows/execute':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)

            try:
                data = json.loads(post_data.decode('utf-8'))
                flow_type = data.get('flow_type', '')

                response_data = self.execute_demo_flow(flow_type, data.get('params', {}))

                self.send_response(200)
                self.send_header('Content-type', 'application/json')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(json.dumps(response_data).encode())

            except Exception as e:
                self.send_error(400, f"Bad request: {str(e)}")
            return

        self.send_error(405, "Method not allowed")

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def serve_demo_page(self):
        demo_html = '''<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AI Browser - Live Demo</title>
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; margin: 0; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #333; }
        .container { max-width: 1200px; margin: 0 auto; padding: 2rem; }
        .header { text-align: center; color: white; margin-bottom: 2rem; }
        .header h1 { font-size: 3rem; margin-bottom: 0.5rem; }
        .header p { font-size: 1.2rem; opacity: 0.9; }
        .status-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1rem; margin-bottom: 2rem; }
        .status-card { background: white; padding: 1.5rem; border-radius: 1rem; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
        .status-card h3 { margin-top: 0; color: #667eea; }
        .status-indicator { display: inline-block; width: 12px; height: 12px; border-radius: 50%; background: #10b981; margin-right: 0.5rem; }
        .demo-section { background: white; border-radius: 1rem; padding: 2rem; margin-bottom: 2rem; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
        .demo-chat { border: 1px solid #e5e7eb; border-radius: 0.5rem; height: 300px; overflow-y: auto; padding: 1rem; margin-bottom: 1rem; }
        .chat-input { width: 70%; padding: 0.75rem; border: 1px solid #d1d5db; border-radius: 0.5rem; }
        .chat-button { padding: 0.75rem 1.5rem; background: #667eea; color: white; border: none; border-radius: 0.5rem; cursor: pointer; margin-left: 0.5rem; }
        .flow-buttons { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-bottom: 1rem; }
        .flow-btn { padding: 1rem; background: linear-gradient(135deg, #667eea, #764ba2); color: white; border: none; border-radius: 0.5rem; cursor: pointer; font-size: 1rem; }
        .flow-btn:hover { transform: translateY(-2px); transition: transform 0.2s; }
        .download-section { text-align: center; padding: 2rem; background: #f3f4f6; border-radius: 1rem; }
        .download-btn { padding: 1rem 2rem; background: #10b981; color: white; border: none; border-radius: 0.5rem; font-size: 1.1rem; cursor: pointer; text-decoration: none; display: inline-block; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🤖 AI Browser</h1>
            <p>AI-first consumer browser with intelligent automation - Live Demo</p>
        </div>

        <div class="status-grid">
            <div class="status-card">
                <h3><span class="status-indicator"></span>Demo Server Status</h3>
                <p id="server-status">✅ Running on port 8080</p>
            </div>
            <div class="status-card">
                <h3><span class="status-indicator"></span>Extension Files</h3>
                <p id="extension-status">✅ Available for download</p>
            </div>
            <div class="status-card">
                <h3><span class="status-indicator"></span>AI Features</h3>
                <p id="ai-status">✅ Demo mode active</p>
            </div>
        </div>

        <div class="demo-section">
            <h2>💬 Chat with AI Assistant</h2>
            <div class="demo-chat" id="demo-chat"></div>
            <div>
                <input type="text" id="chat-input" class="chat-input" placeholder="Ask me anything about web browsing..." />
                <button onclick="sendMessage()" class="chat-button">Send</button>
            </div>
        </div>

        <div class="demo-section">
            <h2>🚀 Test AI Flows</h2>
            <div class="flow-buttons">
                <button onclick="testFlow('summarize_page')" class="flow-btn">📄 Summarize Page</button>
                <button onclick="testFlow('organize_tabs')" class="flow-btn">📂 Organize Tabs</button>
                <button onclick="testFlow('set_reminder')" class="flow-btn">⏰ Set Reminder</button>
            </div>
            <div id="flow-results" style="margin-top: 1rem; padding: 1rem; background: #f9fafb; border-radius: 0.5rem; min-height: 50px;"></div>
        </div>

        <div class="download-section">
            <h2>📦 Download AI Browser Extension</h2>
            <p>Get the complete browser extension to use with Chrome</p>
            <a href="/extension.zip" class="download-btn">Download Extension</a>
            <p style="margin-top: 1rem; color: #666;">
                Load the extension in Chrome: Settings → Extensions → Developer Mode → Load Unpacked
            </p>
        </div>
    </div>

    <script>
        function addMessage(content, isUser = false) {
            const chat = document.getElementById('demo-chat');
            const msg = document.createElement('div');
            msg.style.cssText = `margin-bottom: 1rem; padding: 0.75rem; border-radius: 0.5rem; ${isUser ? 'background: #3b82f6; color: white; text-align: right;' : 'background: #f3f4f6;'}`;
            msg.innerHTML = content;
            chat.appendChild(msg);
            chat.scrollTop = chat.scrollHeight;
        }

        async function sendMessage() {
            const input = document.getElementById('chat-input');
            const message = input.value.trim();
            if (!message) return;

            addMessage(message, true);
            input.value = '';

            try {
                const response = await fetch('/api/v1/chat/message', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ message })
                });

                const data = await response.json();
                addMessage(data.response);
            } catch (error) {
                addMessage('Error: ' + error.message);
            }
        }

        async function testFlow(flowType) {
            const results = document.getElementById('flow-results');
            results.innerHTML = `<div style="color: #666;">🔄 Executing ${flowType}...</div>`;

            try {
                const response = await fetch('/api/v1/flows/execute', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ flow_type: flowType })
                });

                const data = await response.json();
                results.innerHTML = `<div style="color: #10b981;">✅ ${data.message || 'Flow executed successfully'}</div><pre style="margin-top: 0.5rem; color: #666; font-size: 0.9rem;">${JSON.stringify(data, null, 2)}</pre>`;
            } catch (error) {
                results.innerHTML = `<div style="color: #ef4444;">❌ Error: ${error.message}</div>`;
            }
        }

        document.getElementById('chat-input').addEventListener('keypress', function(e) {
            if (e.key === 'Enter') sendMessage();
        });

        // Add welcome message
        addMessage('👋 Welcome to AI Browser! I can help you with web browsing tasks. Try asking me something!');
    </script>
</body>
</html>'''

        self.send_response(200)
        self.send_header('Content-type', 'text/html')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(demo_html.encode())

    def generate_demo_response(self, message):
        """Generate demo responses for chat"""
        message_lower = message.lower()

        if 'summarize' in message_lower or 'summary' in message_lower:
            return "📄 I can help you summarize web pages! In the full version, I analyze page content and provide key insights. This demo shows how I would extract main points, key facts, and relevant information from any webpage."

        elif 'organize' in message_lower or 'tabs' in message_lower:
            return "📂 I can organize your browser tabs automatically! I group similar tabs together by topic - like putting all your shopping tabs in one group, work-related tabs in another, and research tabs in a third group. Very handy for keeping your browser tidy!"

        elif 'remind' in message_lower or 'reminder' in message_lower:
            return "⏰ I can set intelligent reminders for you! Just tell me what and when - like 'remind me to follow up on that email tomorrow' or 'remind me about the meeting in 30 minutes'. I'll remember the context too!"

        elif 'help' in message_lower:
            return "🤖 I'm your AI browser assistant! I can:\n\n📄 Summarize web pages\n📂 Organize your tabs by topic\n⏰ Set smart reminders\n💬 Answer questions about browsing\n\nTry asking me to do any of these things!"

        else:
            return f"🤖 Thanks for your message: '{message}'. In the full AI Browser, I would provide intelligent responses based on your browsing context. I can help with summarization, tab organization, reminders, and much more! Try asking me about these features."

    def execute_demo_flow(self, flow_type, params):
        """Execute demo AI flows"""
        if flow_type == 'summarize_page':
            return {
                "flow_type": "summarize_page",
                "status": "completed",
                "message": "Page summarized successfully!",
                "result": {
                    "summary": "🔍 **Demo Summary**: This would be a concise summary of the current page's main points, key insights, and important information. The AI analyzes content structure, identifies key topics, and presents them in an easy-to-digest format.",
                    "key_points": [
                        "Main topic identification and context analysis",
                        "Important facts and figures extraction",
                        "Actionable insights and recommendations"
                    ],
                    "word_count": 157,
                    "reading_time": "1 minute"
                }
            }

        elif flow_type == 'organize_tabs':
            return {
                "flow_type": "organize_tabs",
                "status": "completed",
                "message": "Tabs organized into 3 groups!",
                "result": {
                    "groups_created": 3,
                    "groups": [
                        {"name": "Work & Productivity", "count": 4, "color": "#3b82f6"},
                        {"name": "Research & Learning", "count": 6, "color": "#10b981"},
                        {"name": "Shopping & Entertainment", "count": 3, "color": "#f59e0b"}
                    ],
                    "total_tabs_organized": 13
                }
            }

        elif flow_type == 'set_reminder':
            return {
                "flow_type": "set_reminder",
                "status": "completed",
                "message": "Reminder set successfully!",
                "result": {
                    "reminder_id": "demo_reminder_001",
                    "text": "Demo reminder: Check AI Browser features",
                    "scheduled_time": datetime.now().isoformat(),
                    "context": {
                        "page_title": "AI Browser Demo",
                        "page_url": "http://localhost:8080"
                    }
                }
            }

        else:
            return {
                "status": "error",
                "message": f"Unknown flow type: {flow_type}",
                "available_flows": ["summarize_page", "organize_tabs", "set_reminder"]
            }

def create_extension_zip():
    """Create a zip file of the extension for download"""
    import zipfile
    from pathlib import Path

    extension_dir = Path(__file__).parent / 'extension'
    zip_path = Path(__file__).parent / 'extension.zip'

    if not extension_dir.exists():
        print(f"Extension directory not found: {extension_dir}")
        return False

    try:
        with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zipf:
            for file_path in extension_dir.rglob('*'):
                if file_path.is_file():
                    arcname = file_path.relative_to(extension_dir.parent)
                    zipf.write(file_path, arcname)

        print(f"Created extension.zip with {len(zipf.namelist())} files")
        return True
    except Exception as e:
        print(f"Failed to create extension zip: {e}")
        return False

def main():
    print("🤖 Starting AI Browser Simple Demo Server...")
    print("=" * 50)

    # Create extension zip
    create_extension_zip()

    PORT = 8080

    try:
        with socketserver.TCPServer(("", PORT), AIBrowserDemoHandler) as httpd:
            server_url = f"http://localhost:{PORT}"

            print(f"✅ Demo server running at: {server_url}")
            print(f"📊 API Health Check: {server_url}/api/v1/health")
            print(f"📦 Extension Download: {server_url}/extension.zip")
            print("\n🚀 Features available:")
            print("   • Interactive chat with AI assistant")
            print("   • Live AI flow demonstrations")
            print("   • Extension download and installation guide")
            print("\nPress Ctrl+C to stop the server")
            print("=" * 50)

            # Open browser automatically
            try:
                webbrowser.open(server_url)
                print(f"🌐 Opening {server_url} in your browser...")
            except:
                print("💡 Please open the URL manually in your browser")

            httpd.serve_forever()

    except KeyboardInterrupt:
        print("\n🛑 Server stopped by user")
    except Exception as e:
        print(f"❌ Server error: {e}")

if __name__ == "__main__":
    main()