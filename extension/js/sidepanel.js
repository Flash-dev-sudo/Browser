/**
 * Main sidepanel controller for AI Browser
 * Manages tab switching, AI toggle, and component initialization
 */

class SidepanelController {
  constructor() {
    this.currentTab = 'chat';
    this.aiEnabled = true;
    this.components = {};
    this.init();
  }

  async init() {
    console.log('Initializing AI Browser sidepanel...');

    // Initialize DOM elements
    this.initializeElements();

    // Set up event listeners
    this.setupEventListeners();

    // Initialize components
    await this.initializeComponents();

    // Load initial state
    await this.loadInitialState();

    // Check backend connectivity
    this.checkBackendHealth();

    console.log('Sidepanel initialization complete');
  }

  initializeElements() {
    this.elements = {
      aiToggle: document.getElementById('ai-toggle'),
      navTabs: document.querySelectorAll('.nav-tab'),
      tabContents: document.querySelectorAll('.tab-content'),
      loadingIndicator: document.getElementById('loading-indicator')
    };
  }

  setupEventListeners() {
    // AI toggle
    this.elements.aiToggle.addEventListener('change', (e) => {
      this.handleAIToggle(e.target.checked);
    });

    // Navigation tabs
    this.elements.navTabs.forEach(tab => {
      tab.addEventListener('click', (e) => {
        const tabName = e.target.dataset.tab;
        this.switchTab(tabName);
      });
    });

    // Listen for background script messages
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleRuntimeMessage(message, sender, sendResponse);
    });

    // Listen for storage changes
    chrome.storage.onChanged.addListener((changes, namespace) => {
      this.handleStorageChanges(changes, namespace);
    });
  }

  async initializeComponents() {
    try {
      // Initialize chat component
      if (typeof ChatController !== 'undefined') {
        this.components.chat = new ChatController();
      }

      // Initialize tabs component
      if (typeof TabsController !== 'undefined') {
        this.components.tabs = new TabsController();
      }

      // Initialize bookmarks component
      if (typeof BookmarksController !== 'undefined') {
        this.components.bookmarks = new BookmarksController();
      }

      // Initialize reminders component
      if (typeof RemindersController !== 'undefined') {
        this.components.reminders = new RemindersController();
      }

      console.log('Components initialized:', Object.keys(this.components));
    } catch (error) {
      console.error('Component initialization failed:', error);
      this.showError('Failed to initialize some components');
    }
  }

  async loadInitialState() {
    try {
      // Load settings from storage
      const settings = await window.apiClient.getSettings();

      // Update AI toggle state
      this.aiEnabled = settings.aiEnabled !== false;
      this.elements.aiToggle.checked = this.aiEnabled;

      // Update AI state for all components
      this.updateAIState(this.aiEnabled);

      console.log('Initial state loaded:', settings);
    } catch (error) {
      console.error('Failed to load initial state:', error);
    }
  }

  async checkBackendHealth() {
    try {
      const isHealthy = await window.apiClient.healthCheck();

      if (!isHealthy) {
        this.showWarning('Backend service is not responding. Some AI features may not work.');
      }
    } catch (error) {
      console.warn('Health check failed:', error);
    }
  }

  switchTab(tabName) {
    if (this.currentTab === tabName) return;

    // Update navigation
    this.elements.navTabs.forEach(tab => {
      tab.classList.toggle('active', tab.dataset.tab === tabName);
    });

    // Update tab content
    this.elements.tabContents.forEach(content => {
      content.classList.toggle('active', content.id === `${tabName}-tab`);
    });

    // Notify components of tab change
    if (this.components[tabName]?.onTabActivated) {
      this.components[tabName].onTabActivated();
    }

    this.currentTab = tabName;
    console.log('Switched to tab:', tabName);
  }

  async handleAIToggle(enabled) {
    try {
      this.showLoading('Updating AI settings...');

      // Update backend
      await window.apiClient.toggleAI(enabled);

      this.aiEnabled = enabled;

      // Update all components
      this.updateAIState(enabled);

      // Show feedback
      const message = enabled ? 'AI features enabled' : 'AI features disabled';
      this.showSuccess(message);

      console.log('AI toggled:', enabled);
    } catch (error) {
      console.error('AI toggle failed:', error);

      // Revert toggle state
      this.elements.aiToggle.checked = !enabled;

      this.showError('Failed to update AI settings');
    } finally {
      this.hideLoading();
    }
  }

  updateAIState(enabled) {
    // Update component states
    Object.values(this.components).forEach(component => {
      if (component.updateAIState) {
        component.updateAIState(enabled);
      }
    });

    // Update UI state
    document.body.classList.toggle('ai-disabled', !enabled);
  }

  handleRuntimeMessage(message, sender, sendResponse) {
    const { type, data } = message;

    switch (type) {
      case 'AI_TOGGLE_CHANGED':
        this.elements.aiToggle.checked = data.enabled;
        this.updateAIState(data.enabled);
        break;

      case 'TAB_UPDATED':
        if (this.components.tabs?.handleTabUpdate) {
          this.components.tabs.handleTabUpdate(data);
        }
        break;

      case 'REMINDER_TRIGGERED':
        if (this.components.reminders?.handleReminderTriggered) {
          this.components.reminders.handleReminderTriggered(data);
        }
        break;

      default:
        console.log('Unhandled runtime message:', message);
    }
  }

  handleStorageChanges(changes, namespace) {
    if (namespace === 'local') {
      if (changes.aiEnabled) {
        this.elements.aiToggle.checked = changes.aiEnabled.newValue;
        this.updateAIState(changes.aiEnabled.newValue);
      }
    }
  }

  // UI feedback methods
  showLoading(message = 'Loading...') {
    const indicator = this.elements.loadingIndicator;
    const text = indicator.querySelector('span');

    if (text) {
      text.textContent = message;
    }

    indicator.classList.remove('hidden');
  }

  hideLoading() {
    this.elements.loadingIndicator.classList.add('hidden');
  }

  showSuccess(message) {
    this.showNotification(message, 'success');
  }

  showError(message) {
    this.showNotification(message, 'error');
  }

  showWarning(message) {
    this.showNotification(message, 'warning');
  }

  showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;

    // Style the notification
    Object.assign(notification.style, {
      position: 'fixed',
      top: '1rem',
      right: '1rem',
      padding: '0.75rem 1rem',
      borderRadius: '0.5rem',
      color: 'white',
      fontSize: '0.875rem',
      fontWeight: '500',
      zIndex: '2000',
      transform: 'translateX(100%)',
      transition: 'transform 0.3s ease',
      maxWidth: '250px',
      wordWrap: 'break-word'
    });

    // Set background color based on type
    switch (type) {
      case 'success':
        notification.style.backgroundColor = '#10b981';
        break;
      case 'error':
        notification.style.backgroundColor = '#ef4444';
        break;
      case 'warning':
        notification.style.backgroundColor = '#f59e0b';
        break;
      default:
        notification.style.backgroundColor = '#6366f1';
    }

    // Add to DOM and animate in
    document.body.appendChild(notification);

    setTimeout(() => {
      notification.style.transform = 'translateX(0)';
    }, 10);

    // Remove after 3 seconds
    setTimeout(() => {
      notification.style.transform = 'translateX(100%)';
      setTimeout(() => {
        if (notification.parentNode) {
          notification.parentNode.removeChild(notification);
        }
      }, 300);
    }, 3000);

    console.log(`Notification [${type}]:`, message);
  }

  // Utility methods
  async executeAIFlow(flowType, params = {}) {
    if (!this.aiEnabled) {
      this.showError('AI features are disabled');
      return null;
    }

    try {
      this.showLoading(`Executing ${flowType}...`);

      const result = await window.apiClient.executeFlow(flowType, params);

      this.showSuccess(`${flowType} completed successfully`);

      return result;
    } catch (error) {
      console.error('Flow execution failed:', error);
      this.showError(window.apiClient.formatError(error));
      return null;
    } finally {
      this.hideLoading();
    }
  }

  async getCurrentPageContext() {
    try {
      const tab = await window.apiClient.getCurrentTab();
      const content = await window.apiClient.getPageContent();

      return {
        tabId: tab?.id,
        url: tab?.url,
        title: tab?.title,
        ...content
      };
    } catch (error) {
      console.error('Failed to get page context:', error);
      return null;
    }
  }

  // Expose methods for component use
  getComponents() {
    return this.components;
  }

  isAIEnabled() {
    return this.aiEnabled;
  }
}

// Initialize sidepanel when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  window.sidepanelController = new SidepanelController();
});

// Handle extension context invalidation
if (typeof chrome !== 'undefined' && chrome.runtime) {
  chrome.runtime.onConnect.addListener((port) => {
    port.onDisconnect.addListener(() => {
      if (chrome.runtime.lastError) {
        console.log('Extension context invalidated, reloading...');
        window.location.reload();
      }
    });
  });
}