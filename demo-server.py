#!/usr/bin/env python3
"""
AI Browser Demo Server - Simplified
"""

import json
import os
import threading
import webbrowser
from datetime import datetime
from http.server import HTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlparse


class DemoHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(Path(__file__).parent), **kwargs)

    def do_GET(self):
        parsed_path = urlparse(self.path)

        # API Health check
        if parsed_path.path == '/api/v1/health':
            self.send_json_response({
                "status": "healthy",
                "timestamp": datetime.now().isoformat(),
                "version": "0.1.0"
            })
            return

        # API Flows list
        elif parsed_path.path == '/api/v1/flows':
            self.send_json_response({
                "flows": [
                    {"id": "summarize_page", "name": "Summarize Page"},
                    {"id": "organize_tabs", "name": "Organize Tabs"},
                    {"id": "set_reminder", "name": "Set Reminder"}
                ]
            })
            return

        # Demo homepage
        elif parsed_path.path == '/' or parsed_path.path == '/index.html':
            self.serve_demo_page()
            return

        super().do_GET()

    def do_POST(self):
        parsed_path = urlparse(self.path)

        if parsed_path.path == '/api/v1/chat/message':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            data = json.loads(post_data.decode('utf-8'))

            response = self.generate_chat_response(data.get('message', ''))
            self.send_json_response({"response": response, "session_id": "demo"})
            return

        elif parsed_path.path == '/api/v1/flows/execute':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            data = json.loads(post_data.decode('utf-8'))

            result = self.execute_flow(data.get('flow_type', ''))
            self.send_json_response(result)
            return

        self.send_error(405)

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def send_json_response(self, data):
        self.send_response(200)
        self.send_header('Content-type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(json.dumps(data).encode())

    def serve_demo_page(self):
        html = '''<!DOCTYPE html>
<html>
<head>
    <title>AI Browser - Live Demo</title>
    <style>
        body { font-family: system-ui, sans-serif; margin: 0; background: linear-gradient(135deg, #667eea, #764ba2); color: #333; }
        .container { max-width: 1200px; margin: 0 auto; padding: 2rem; }
        .header { text-align: center; color: white; margin-bottom: 2rem; }
        .header h1 { font-size: 2.5rem; margin: 0; }
        .status-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 1rem; margin-bottom: 2rem; }
        .card { background: white; padding: 1.5rem; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .demo-section { background: white; border-radius: 8px; padding: 2rem; margin-bottom: 2rem; }
        .demo-chat { border: 1px solid #ddd; border-radius: 4px; height: 250px; overflow-y: auto; padding: 1rem; margin-bottom: 1rem; background: #f9f9f9; }
        .chat-input { width: 70%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; }
        .btn { padding: 8px 16px; background: #667eea; color: white; border: none; border-radius: 4px; cursor: pointer; margin-left: 8px; }
        .btn:hover { background: #5a67d8; }
        .flow-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-bottom: 1rem; }
        .flow-btn { padding: 1rem; background: linear-gradient(135deg, #667eea, #764ba2); color: white; border: none; border-radius: 4px; cursor: pointer; }
        .flow-btn:hover { transform: translateY(-2px); transition: transform 0.2s; }
        .results { margin-top: 1rem; padding: 1rem; background: #f0f4f8; border-radius: 4px; border-left: 4px solid #667eea; }
        .status-ok { color: #10b981; font-weight: bold; }
        .download-section { text-align: center; background: #f8f9fa; padding: 2rem; border-radius: 8px; }
        .download-btn { padding: 12px 24px; background: #10b981; color: white; text-decoration: none; border-radius: 4px; font-weight: bold; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>AI Browser - Live Demo</h1>
            <p>AI-first consumer browser with intelligent automation</p>
        </div>

        <div class="status-grid">
            <div class="card">
                <h3>Demo Server</h3>
                <p class="status-ok">✓ Running on localhost:8080</p>
            </div>
            <div class="card">
                <h3>Extension Files</h3>
                <p class="status-ok">✓ Available for download</p>
            </div>
            <div class="card">
                <h3>AI Features</h3>
                <p class="status-ok">✓ Demo mode active</p>
            </div>
        </div>

        <div class="demo-section">
            <h2>Chat with AI Assistant</h2>
            <div class="demo-chat" id="chat-area"></div>
            <input type="text" id="chat-input" class="chat-input" placeholder="Ask me about web browsing..." />
            <button onclick="sendMessage()" class="btn">Send</button>
        </div>

        <div class="demo-section">
            <h2>Test AI Flows</h2>
            <div class="flow-grid">
                <button onclick="testFlow('summarize_page')" class="flow-btn">Summarize Page</button>
                <button onclick="testFlow('organize_tabs')" class="flow-btn">Organize Tabs</button>
                <button onclick="testFlow('set_reminder')" class="flow-btn">Set Reminder</button>
            </div>
            <div id="results" class="results" style="display: none;"></div>
        </div>

        <div class="download-section">
            <h2>Download Extension</h2>
            <p>Load the browser extension in Chrome Developer Mode</p>
            <a href="/extension/" class="download-btn">View Extension Files</a>
            <p style="margin-top: 1rem; color: #666; font-size: 0.9rem;">
                Chrome → Settings → Extensions → Developer Mode → Load Unpacked
            </p>
        </div>
    </div>

    <script>
        function addChatMessage(text, isUser = false) {
            const chat = document.getElementById('chat-area');
            const msg = document.createElement('div');
            msg.style.cssText = `margin-bottom: 8px; padding: 8px; border-radius: 4px; ${isUser ? 'background: #e6f3ff; text-align: right;' : 'background: #f0f0f0;'}`;
            msg.textContent = text;
            chat.appendChild(msg);
            chat.scrollTop = chat.scrollHeight;
        }

        async function sendMessage() {
            const input = document.getElementById('chat-input');
            const message = input.value.trim();
            if (!message) return;

            addChatMessage(message, true);
            input.value = '';

            try {
                const response = await fetch('/api/v1/chat/message', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ message })
                });
                const data = await response.json();
                addChatMessage(data.response);
            } catch (error) {
                addChatMessage('Error: ' + error.message);
            }
        }

        async function testFlow(flowType) {
            const results = document.getElementById('results');
            results.style.display = 'block';
            results.innerHTML = 'Executing ' + flowType + '...';

            try {
                const response = await fetch('/api/v1/flows/execute', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ flow_type: flowType })
                });
                const data = await response.json();
                results.innerHTML = '<strong>Success!</strong><br>' + (data.message || JSON.stringify(data));
            } catch (error) {
                results.innerHTML = '<strong>Error:</strong> ' + error.message;
            }
        }

        document.getElementById('chat-input').addEventListener('keypress', function(e) {
            if (e.key === 'Enter') sendMessage();
        });

        // Welcome message
        addChatMessage('Welcome to AI Browser! Ask me about summarizing pages, organizing tabs, or setting reminders.');
    </script>
</body>
</html>'''

        self.send_response(200)
        self.send_header('Content-type', 'text/html')
        self.end_headers()
        self.wfile.write(html.encode())

    def generate_chat_response(self, message):
        msg = message.lower()
        if 'summarize' in msg:
            return "I can analyze web pages and provide key insights and summaries!"
        elif 'organize' in msg or 'tabs' in msg:
            return "I can automatically group your browser tabs by topic and content similarity!"
        elif 'remind' in msg:
            return "I can set smart reminders with context about what you're working on!"
        else:
            return f"Thanks for your message! I'm an AI assistant that helps with web browsing tasks."

    def execute_flow(self, flow_type):
        if flow_type == 'summarize_page':
            return {"status": "success", "message": "Page would be summarized with key points and insights"}
        elif flow_type == 'organize_tabs':
            return {"status": "success", "message": "Tabs would be organized into 3 groups by topic"}
        elif flow_type == 'set_reminder':
            return {"status": "success", "message": "Reminder would be set with current page context"}
        else:
            return {"status": "error", "message": "Unknown flow type"}


def main():
    PORT = 8080
    print("AI Browser Demo Server")
    print("=" * 30)

    try:
        with HTTPServer(("", PORT), DemoHandler) as server:
            url = f"http://localhost:{PORT}"
            print(f"Server running at: {url}")
            print(f"Health check: {url}/api/v1/health")
            print("\nPress Ctrl+C to stop")

            # Try to open browser
            try:
                webbrowser.open(url)
                print(f"Opening {url} in browser...")
            except:
                print("Please open the URL manually")

            server.serve_forever()

    except KeyboardInterrupt:
        print("\nServer stopped")
    except Exception as e:
        print(f"Error: {e}")


if __name__ == "__main__":
    main()