/**
 * API client for AI Browser extension
 * Handles all communication with the backend API
 */

class APIClient {
  constructor() {
    this.baseURL = 'http://localhost:8000/api/v1';
    this.sessionId = null;
  }

  /**
   * Send message to background script and handle API calls
   */
  async sendMessage(type, data = {}) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({ type, data }, (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }

        if (response.success) {
          resolve(response.data);
        } else {
          reject(new Error(response.error || 'Unknown error'));
        }
      });
    });
  }

  /**
   * Toggle AI functionality
   */
  async toggleAI(enabled) {
    return this.sendMessage('TOGGLE_AI', { enabled });
  }

  /**
   * Send chat message to AI
   */
  async sendChatMessage(message, context = null) {
    try {
      const response = await this.sendMessage('SEND_CHAT_MESSAGE', {
        message,
        context
      });

      if (response.session_id) {
        this.sessionId = response.session_id;
      }

      return response;
    } catch (error) {
      console.error('Chat message failed:', error);
      throw error;
    }
  }

  /**
   * Execute AI flow
   */
  async executeFlow(flowType, params = {}) {
    return this.sendMessage('EXECUTE_FLOW', {
      flowType,
      params
    });
  }

  /**
   * Get tab groups
   */
  async getTabGroups() {
    return this.sendMessage('GET_TAB_GROUPS');
  }

  /**
   * Create reminder
   */
  async createReminder(reminderData) {
    return this.sendMessage('CREATE_REMINDER', reminderData);
  }

  /**
   * Get user settings
   */
  async getSettings() {
    return this.sendMessage('GET_SETTINGS');
  }

  /**
   * Get current tab info
   */
  async getCurrentTab() {
    return new Promise((resolve) => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        resolve(tabs[0] || null);
      });
    });
  }

  /**
   * Get all tabs
   */
  async getAllTabs() {
    return new Promise((resolve) => {
      chrome.tabs.query({}, (tabs) => {
        resolve(tabs);
      });
    });
  }

  /**
   * Get bookmarks
   */
  async getBookmarks() {
    return new Promise((resolve) => {
      chrome.bookmarks.getTree((bookmarks) => {
        resolve(bookmarks);
      });
    });
  }

  /**
   * Add bookmark
   */
  async addBookmark(title, url) {
    return new Promise((resolve, reject) => {
      chrome.bookmarks.create({ title, url }, (bookmark) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(bookmark);
        }
      });
    });
  }

  /**
   * Health check for backend connectivity
   */
  async healthCheck() {
    try {
      const response = await fetch(`${this.baseURL}/health`);
      return response.ok;
    } catch (error) {
      console.error('Health check failed:', error);
      return false;
    }
  }

  /**
   * Get page content for AI processing
   */
  async getPageContent(tabId = null) {
    return new Promise((resolve) => {
      const target = tabId ? { tabId } : { active: true, currentWindow: true };

      chrome.scripting.executeScript({
        target,
        function: () => {
          // Extract page content
          const title = document.title;
          const url = window.location.href;
          const metaDescription = document.querySelector('meta[name="description"]')?.content || '';

          // Get main content (simplified extraction)
          const contentSelectors = [
            'main',
            'article',
            '.content',
            '#content',
            '.post',
            '.article'
          ];

          let content = '';
          for (const selector of contentSelectors) {
            const element = document.querySelector(selector);
            if (element) {
              content = element.innerText;
              break;
            }
          }

          // Fallback to body if no specific content found
          if (!content) {
            content = document.body.innerText;
          }

          // Limit content length
          if (content.length > 2000) {
            content = content.substring(0, 2000) + '...';
          }

          return {
            title,
            url,
            metaDescription,
            content,
            timestamp: Date.now()
          };
        }
      }, (results) => {
        if (chrome.runtime.lastError) {
          resolve(null);
        } else {
          resolve(results[0]?.result || null);
        }
      });
    });
  }

  /**
   * Show notification
   */
  async showNotification(title, message, type = 'basic') {
    return new Promise((resolve) => {
      chrome.notifications.create({
        type: type,
        iconUrl: 'icons/icon48.png',
        title: title,
        message: message
      }, (notificationId) => {
        resolve(notificationId);
      });
    });
  }

  /**
   * Format error messages for user display
   */
  formatError(error) {
    if (error.message?.includes('Failed to fetch')) {
      return 'Unable to connect to AI service. Please make sure the backend is running.';
    }

    if (error.message?.includes('AI is disabled')) {
      return 'AI features are currently disabled. Please enable AI to use this feature.';
    }

    return error.message || 'An unexpected error occurred. Please try again.';
  }
}

// Create global API client instance
window.apiClient = new APIClient();

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = APIClient;
}