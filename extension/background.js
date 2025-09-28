/**
 * Background service worker for AI Browser extension
 * Handles API communication, tab management, and AI orchestration
 */

const API_BASE_URL = 'http://localhost:8000/api/v1';

class AIBrowserBackground {
  constructor() {
    this.aiEnabled = true;
    this.currentSession = null;
    this.init();
  }

  init() {
    // Initialize extension state
    chrome.runtime.onInstalled.addListener(() => {
      this.setupDefaultSettings();
    });

    // Message handling from popup/sidepanel/content scripts
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleMessage(message, sender, sendResponse);
      return true; // Keep message channel open for async responses
    });

    // Tab event handlers for AI features
    chrome.tabs.onCreated.addListener((tab) => this.handleTabCreated(tab));
    chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) =>
      this.handleTabUpdated(tabId, changeInfo, tab)
    );
    chrome.tabs.onRemoved.addListener((tabId, removeInfo) =>
      this.handleTabRemoved(tabId, removeInfo)
    );

    // Context menu for AI actions
    this.setupContextMenus();

    console.log('AI Browser background script initialized');
  }

  async setupDefaultSettings() {
    const settings = {
      aiEnabled: true,
      theme: 'arc-pastel',
      apiEndpoint: API_BASE_URL,
      permissions: {
        pageContent: false,
        bookmarks: false,
        history: false
      }
    };

    await chrome.storage.local.set(settings);
    console.log('Default settings configured');
  }

  setupContextMenus() {
    chrome.contextMenus.removeAll(() => {
      chrome.contextMenus.create({
        id: 'summarize-page',
        title: 'Summarize this page',
        contexts: ['page']
      });

      chrome.contextMenus.create({
        id: 'organize-tabs',
        title: 'Organize my tabs',
        contexts: ['page']
      });

      chrome.contextMenus.create({
        id: 'set-reminder',
        title: 'Set reminder for this page',
        contexts: ['page']
      });
    });

    chrome.contextMenus.onClicked.addListener((info, tab) => {
      this.handleContextMenuClick(info, tab);
    });
  }

  async handleMessage(message, sender, sendResponse) {
    try {
      const { type, data } = message;

      switch (type) {
        case 'TOGGLE_AI':
          const result = await this.toggleAI(data.enabled);
          sendResponse({ success: true, data: result });
          break;

        case 'SEND_CHAT_MESSAGE':
          const chatResponse = await this.sendChatMessage(data.message, data.context);
          sendResponse({ success: true, data: chatResponse });
          break;

        case 'EXECUTE_FLOW':
          const flowResult = await this.executeFlow(data.flowType, data.params);
          sendResponse({ success: true, data: flowResult });
          break;

        case 'GET_TAB_GROUPS':
          const groups = await this.getTabGroups();
          sendResponse({ success: true, data: groups });
          break;

        case 'CREATE_REMINDER':
          const reminder = await this.createReminder(data);
          sendResponse({ success: true, data: reminder });
          break;

        case 'GET_SETTINGS':
          const settings = await this.getSettings();
          sendResponse({ success: true, data: settings });
          break;

        default:
          sendResponse({ success: false, error: 'Unknown message type' });
      }
    } catch (error) {
      console.error('Background message handling error:', error);
      sendResponse({ success: false, error: error.message });
    }
  }

  async toggleAI(enabled) {
    this.aiEnabled = enabled;
    await chrome.storage.local.set({ aiEnabled: enabled });

    // Notify all tabs about AI state change
    const tabs = await chrome.tabs.query({});
    tabs.forEach(tab => {
      chrome.tabs.sendMessage(tab.id, {
        type: 'AI_TOGGLE_CHANGED',
        enabled: enabled
      });
    });

    return { enabled: this.aiEnabled };
  }

  async sendChatMessage(message, context = null) {
    if (!this.aiEnabled) {
      throw new Error('AI is disabled');
    }

    // Get current tab context if not provided
    if (!context) {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      context = {
        url: tab.url,
        title: tab.title,
        tabId: tab.id
      };
    }

    const response = await fetch(`${API_BASE_URL}/chat/message`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: message,
        session_id: this.currentSession || 'default',
        context: context
      })
    });

    if (!response.ok) {
      throw new Error(`Chat API error: ${response.statusText}`);
    }

    const data = await response.json();
    this.currentSession = data.session_id;
    return data;
  }

  async executeFlow(flowType, params = {}) {
    if (!this.aiEnabled) {
      throw new Error('AI is disabled');
    }

    const response = await fetch(`${API_BASE_URL}/flows/execute`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        flow_type: flowType,
        params: params
      })
    });

    if (!response.ok) {
      throw new Error(`Flow execution error: ${response.statusText}`);
    }

    return await response.json();
  }

  async getTabGroups() {
    const response = await fetch(`${API_BASE_URL}/tabs/groups`);
    if (!response.ok) {
      throw new Error(`Tab groups API error: ${response.statusText}`);
    }
    return await response.json();
  }

  async createReminder(reminderData) {
    const response = await fetch(`${API_BASE_URL}/reminders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(reminderData)
    });

    if (!response.ok) {
      throw new Error(`Reminder API error: ${response.statusText}`);
    }

    return await response.json();
  }

  async getSettings() {
    return await chrome.storage.local.get();
  }

  // Tab event handlers
  handleTabCreated(tab) {
    if (this.aiEnabled) {
      console.log('New tab created:', tab.id);
      // Could trigger auto-grouping logic here
    }
  }

  handleTabUpdated(tabId, changeInfo, tab) {
    if (this.aiEnabled && changeInfo.status === 'complete' && tab.url) {
      console.log('Tab updated:', tabId, tab.url);
      // Could trigger page analysis or auto-grouping
    }
  }

  handleTabRemoved(tabId, removeInfo) {
    console.log('Tab removed:', tabId);
    // Cleanup any tab-specific data
  }

  async handleContextMenuClick(info, tab) {
    if (!this.aiEnabled) return;

    try {
      switch (info.menuItemId) {
        case 'summarize-page':
          await this.executeFlow('summarize_page', {
            url: tab.url,
            title: tab.title
          });
          break;

        case 'organize-tabs':
          await this.executeFlow('organize_tabs');
          break;

        case 'set-reminder':
          // Open reminder dialog
          chrome.action.openPopup();
          break;
      }
    } catch (error) {
      console.error('Context menu action failed:', error);
    }
  }
}

// Initialize background script
const aiBrowser = new AIBrowserBackground();

// Health check endpoint
chrome.runtime.onConnect.addListener((port) => {
  if (port.name === 'health-check') {
    port.postMessage({ status: 'healthy', timestamp: Date.now() });
  }
});