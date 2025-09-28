/**
 * Chat controller for AI Browser extension
 * Handles chat dock functionality and AI conversations
 */

class ChatController {
  constructor() {
    this.messages = [];
    this.isProcessing = false;
    this.currentContext = null;
    this.init();
  }

  init() {
    this.initializeElements();
    this.setupEventListeners();
    this.loadChatHistory();
    console.log('Chat controller initialized');
  }

  initializeElements() {
    this.elements = {
      messagesContainer: document.getElementById('chat-messages'),
      chatInput: document.getElementById('chat-input'),
      sendButton: document.getElementById('send-button'),
      quickActions: document.querySelectorAll('.quick-action')
    };

    if (!this.elements.messagesContainer) {
      console.error('Chat elements not found');
      return;
    }
  }

  setupEventListeners() {
    // Send button click
    this.elements.sendButton?.addEventListener('click', () => {
      this.sendMessage();
    });

    // Enter key to send (Shift+Enter for new line)
    this.elements.chatInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.sendMessage();
      }
    });

    // Auto-resize textarea
    this.elements.chatInput?.addEventListener('input', () => {
      this.autoResizeTextarea();
    });

    // Quick action buttons
    this.elements.quickActions?.forEach(button => {
      button.addEventListener('click', (e) => {
        const action = e.target.dataset.action;
        this.handleQuickAction(action);
      });
    });
  }

  async loadChatHistory() {
    try {
      // Load recent chat history from storage
      const { chatHistory } = await chrome.storage.local.get(['chatHistory']);

      if (chatHistory && chatHistory.length > 0) {
        this.messages = chatHistory.slice(-20); // Keep last 20 messages
        this.renderMessages();
      }
    } catch (error) {
      console.error('Failed to load chat history:', error);
    }
  }

  async saveChatHistory() {
    try {
      await chrome.storage.local.set({
        chatHistory: this.messages.slice(-50) // Keep last 50 messages
      });
    } catch (error) {
      console.error('Failed to save chat history:', error);
    }
  }

  async sendMessage() {
    const input = this.elements.chatInput;
    const message = input?.value.trim();

    if (!message || this.isProcessing) return;

    // Clear input
    input.value = '';
    this.autoResizeTextarea();

    // Add user message to chat
    this.addMessage({
      type: 'user',
      content: message,
      timestamp: Date.now()
    });

    // Get current page context
    this.currentContext = await this.getCurrentPageContext();

    // Send to AI
    await this.processAIResponse(message);
  }

  async processAIResponse(message) {
    this.isProcessing = true;
    this.updateSendButton(false);

    // Add typing indicator
    const typingId = this.addTypingIndicator();

    try {
      // Send message to AI backend
      const response = await window.apiClient.sendChatMessage(message, this.currentContext);

      // Remove typing indicator
      this.removeMessage(typingId);

      // Add AI response
      this.addMessage({
        type: 'assistant',
        content: response.response || response.message,
        timestamp: Date.now(),
        metadata: response.metadata
      });

      // Handle any flow execution results
      if (response.flow_executed) {
        this.handleFlowResult(response.flow_result);
      }

    } catch (error) {
      console.error('AI response failed:', error);

      // Remove typing indicator
      this.removeMessage(typingId);

      // Add error message
      this.addMessage({
        type: 'error',
        content: window.apiClient.formatError(error),
        timestamp: Date.now()
      });
    } finally {
      this.isProcessing = false;
      this.updateSendButton(true);
    }
  }

  async handleQuickAction(action) {
    if (this.isProcessing) return;

    try {
      switch (action) {
        case 'summarize':
          await this.executeSummarizeFlow();
          break;
        case 'organize':
          await this.executeOrganizeFlow();
          break;
        case 'remind':
          await this.executeReminderFlow();
          break;
      }
    } catch (error) {
      console.error('Quick action failed:', error);
      this.addMessage({
        type: 'error',
        content: window.apiClient.formatError(error),
        timestamp: Date.now()
      });
    }
  }

  async executeSummarizeFlow() {
    const context = await this.getCurrentPageContext();

    if (!context || !context.url) {
      this.addMessage({
        type: 'error',
        content: 'Unable to access current page. Please make sure you have the necessary permissions.',
        timestamp: Date.now()
      });
      return;
    }

    this.addMessage({
      type: 'user',
      content: '📄 Summarize this page',
      timestamp: Date.now()
    });

    const typingId = this.addTypingIndicator();

    try {
      const result = await window.apiClient.executeFlow('summarize_page', {
        url: context.url,
        title: context.title,
        content: context.content
      });

      this.removeMessage(typingId);

      this.addMessage({
        type: 'assistant',
        content: this.formatSummaryResult(result),
        timestamp: Date.now()
      });

    } catch (error) {
      this.removeMessage(typingId);
      throw error;
    }
  }

  async executeOrganizeFlow() {
    this.addMessage({
      type: 'user',
      content: '📂 Organize my tabs',
      timestamp: Date.now()
    });

    const typingId = this.addTypingIndicator();

    try {
      const result = await window.apiClient.executeFlow('organize_tabs');

      this.removeMessage(typingId);

      this.addMessage({
        type: 'assistant',
        content: this.formatOrganizeResult(result),
        timestamp: Date.now()
      });

      // Refresh tabs component if available
      const tabsComponent = window.sidepanelController?.getComponents().tabs;
      if (tabsComponent?.refreshTabGroups) {
        tabsComponent.refreshTabGroups();
      }

    } catch (error) {
      this.removeMessage(typingId);
      throw error;
    }
  }

  async executeReminderFlow() {
    // Show reminder input dialog
    const reminderText = prompt('What would you like to be reminded about?');
    if (!reminderText) return;

    const timeText = prompt('When should I remind you? (e.g., "in 30 minutes", "tomorrow at 9am")');
    if (!timeText) return;

    this.addMessage({
      type: 'user',
      content: `⏰ Remind me: "${reminderText}" ${timeText}`,
      timestamp: Date.now()
    });

    const typingId = this.addTypingIndicator();

    try {
      const context = await this.getCurrentPageContext();

      const result = await window.apiClient.executeFlow('set_reminder', {
        text: reminderText,
        time: timeText,
        context: context
      });

      this.removeMessage(typingId);

      this.addMessage({
        type: 'assistant',
        content: this.formatReminderResult(result),
        timestamp: Date.now()
      });

    } catch (error) {
      this.removeMessage(typingId);
      throw error;
    }
  }

  addMessage(message) {
    const messageId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    message.id = messageId;

    this.messages.push(message);
    this.renderMessage(message);
    this.scrollToBottom();
    this.saveChatHistory();

    return messageId;
  }

  removeMessage(messageId) {
    const messageElement = document.getElementById(messageId);
    if (messageElement) {
      messageElement.remove();
    }

    this.messages = this.messages.filter(msg => msg.id !== messageId);
  }

  renderMessages() {
    const container = this.elements.messagesContainer;
    if (!container) return;

    // Clear existing messages (except welcome message)
    const existingMessages = container.querySelectorAll('.message');
    existingMessages.forEach(msg => msg.remove());

    // Render all messages
    this.messages.forEach(message => {
      this.renderMessage(message, false);
    });

    this.scrollToBottom();
  }

  renderMessage(message, animate = true) {
    const container = this.elements.messagesContainer;
    if (!container) return;

    const messageElement = document.createElement('div');
    messageElement.className = `message ${message.type}`;
    messageElement.id = message.id;

    if (animate) {
      messageElement.style.opacity = '0';
      messageElement.style.transform = 'translateY(10px)';
    }

    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';

    if (message.type === 'error') {
      bubble.innerHTML = `⚠️ ${message.content}`;
    } else if (message.type === 'typing') {
      bubble.innerHTML = '<div class="typing-dots"><span></span><span></span><span></span></div>';
    } else {
      bubble.innerHTML = this.formatMessageContent(message.content);
    }

    messageElement.appendChild(bubble);

    if (message.timestamp && message.type !== 'typing') {
      const timeElement = document.createElement('div');
      timeElement.className = 'message-time';
      timeElement.textContent = this.formatTime(message.timestamp);
      messageElement.appendChild(timeElement);
    }

    container.appendChild(messageElement);

    if (animate) {
      requestAnimationFrame(() => {
        messageElement.style.opacity = '1';
        messageElement.style.transform = 'translateY(0)';
        messageElement.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
      });
    }
  }

  addTypingIndicator() {
    return this.addMessage({
      type: 'typing',
      content: '',
      timestamp: Date.now()
    });
  }

  formatMessageContent(content) {
    if (!content) return '';

    // Convert markdown-like formatting to HTML
    return content
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`(.*?)`/g, '<code>$1</code>')
      .replace(/\n/g, '<br>');
  }

  formatSummaryResult(result) {
    if (result?.summary) {
      return `📄 **Page Summary:**\n\n${result.summary}`;
    }
    return 'Page summarized successfully!';
  }

  formatOrganizeResult(result) {
    if (result?.groups) {
      const groupCount = result.groups.length;
      return `📂 **Tabs Organized!**\n\nCreated ${groupCount} tab groups based on content similarity.`;
    }
    return 'Tabs organized successfully!';
  }

  formatReminderResult(result) {
    if (result?.scheduled_time) {
      return `⏰ **Reminder Set!**\n\nI'll remind you at ${new Date(result.scheduled_time).toLocaleString()}.`;
    }
    return 'Reminder set successfully!';
  }

  formatTime(timestamp) {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  autoResizeTextarea() {
    const textarea = this.elements.chatInput;
    if (!textarea) return;

    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
  }

  updateSendButton(enabled) {
    const button = this.elements.sendButton;
    if (!button) return;

    button.disabled = !enabled;
    button.style.opacity = enabled ? '1' : '0.5';
  }

  scrollToBottom() {
    const container = this.elements.messagesContainer;
    if (!container) return;

    container.scrollTop = container.scrollHeight;
  }

  async getCurrentPageContext() {
    return window.sidepanelController?.getCurrentPageContext() || null;
  }

  handleFlowResult(flowResult) {
    if (flowResult?.notification) {
      window.sidepanelController?.showSuccess(flowResult.notification);
    }
  }

  updateAIState(enabled) {
    const container = this.elements.messagesContainer?.parentElement;
    if (container) {
      container.classList.toggle('ai-disabled', !enabled);
    }

    if (!enabled) {
      this.addMessage({
        type: 'assistant',
        content: '🤖 AI features are currently disabled. Enable AI to continue our conversation.',
        timestamp: Date.now()
      });
    }
  }

  onTabActivated() {
    // Refresh context when chat tab becomes active
    this.getCurrentPageContext().then(context => {
      this.currentContext = context;
    });

    // Scroll to bottom in case messages were added while tab was inactive
    setTimeout(() => this.scrollToBottom(), 100);
  }
}

// Add CSS for typing indicator
const typingCSS = `
.typing-dots {
  display: inline-flex;
  gap: 2px;
  align-items: center;
}

.typing-dots span {
  width: 4px;
  height: 4px;
  background-color: currentColor;
  border-radius: 50%;
  opacity: 0.4;
  animation: typing-pulse 1.4s infinite;
}

.typing-dots span:nth-child(1) { animation-delay: 0s; }
.typing-dots span:nth-child(2) { animation-delay: 0.2s; }
.typing-dots span:nth-child(3) { animation-delay: 0.4s; }

@keyframes typing-pulse {
  0%, 60%, 100% { opacity: 0.4; }
  30% { opacity: 1; }
}
`;

// Inject typing CSS
const styleElement = document.createElement('style');
styleElement.textContent = typingCSS;
document.head.appendChild(styleElement);

// Export for global access
window.ChatController = ChatController;