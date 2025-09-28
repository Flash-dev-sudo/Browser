/**
 * Tabs controller for AI Browser extension
 * Handles tab management and organization
 */

class TabsController {
  constructor() {
    this.tabGroups = [];
    this.ungroupedTabs = [];
    this.init();
  }

  init() {
    this.initializeElements();
    this.setupEventListeners();
    this.loadTabs();
    console.log('Tabs controller initialized');
  }

  initializeElements() {
    this.elements = {
      organizeButton: document.getElementById('organize-tabs-btn'),
      tabGroupsContainer: document.getElementById('tab-groups'),
      ungroupedTabsList: document.getElementById('ungrouped-tabs-list')
    };
  }

  setupEventListeners() {
    // Auto-organize button
    this.elements.organizeButton?.addEventListener('click', () => {
      this.organizeTabsWithAI();
    });

    // Listen for tab events from background script
    chrome.tabs.onCreated.addListener(() => this.refreshTabs());
    chrome.tabs.onRemoved.addListener(() => this.refreshTabs());
    chrome.tabs.onUpdated.addListener(() => this.refreshTabs());
  }

  async loadTabs() {
    await this.refreshTabs();
    await this.refreshTabGroups();
  }

  async refreshTabs() {
    try {
      const tabs = await window.apiClient.getAllTabs();

      // Separate grouped and ungrouped tabs
      const groupedTabIds = new Set();
      this.tabGroups.forEach(group => {
        group.tabs?.forEach(tab => groupedTabIds.add(tab.id));
      });

      this.ungroupedTabs = tabs.filter(tab => !groupedTabIds.has(tab.id));

      this.renderUngroupedTabs();
    } catch (error) {
      console.error('Failed to refresh tabs:', error);
    }
  }

  async refreshTabGroups() {
    try {
      const groups = await window.apiClient.getTabGroups();
      this.tabGroups = groups || [];
      this.renderTabGroups();
    } catch (error) {
      console.error('Failed to refresh tab groups:', error);
    }
  }

  async organizeTabsWithAI() {
    if (!window.sidepanelController?.isAIEnabled()) {
      window.sidepanelController?.showError('AI features are disabled');
      return;
    }

    try {
      window.sidepanelController?.showLoading('Organizing tabs with AI...');

      const result = await window.apiClient.executeFlow('organize_tabs');

      if (result?.groups) {
        await this.refreshTabGroups();
        await this.refreshTabs();

        window.sidepanelController?.showSuccess(`Created ${result.groups.length} tab groups`);
      }

    } catch (error) {
      console.error('Tab organization failed:', error);
      window.sidepanelController?.showError(window.apiClient.formatError(error));
    } finally {
      window.sidepanelController?.hideLoading();
    }
  }

  renderTabGroups() {
    const container = this.elements.tabGroupsContainer;
    if (!container) return;

    container.innerHTML = '';

    if (this.tabGroups.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>No tab groups yet</p>
          <p class="empty-state-sub">Use AI to organize your tabs automatically</p>
        </div>
      `;
      return;
    }

    this.tabGroups.forEach(group => {
      const groupElement = this.createTabGroupElement(group);
      container.appendChild(groupElement);
    });
  }

  createTabGroupElement(group) {
    const groupDiv = document.createElement('div');
    groupDiv.className = 'tab-group';
    groupDiv.dataset.groupId = group.id;

    const header = document.createElement('div');
    header.className = 'tab-group-header';

    const nameSpan = document.createElement('span');
    nameSpan.className = 'tab-group-name';
    nameSpan.textContent = group.name || 'Untitled Group';

    const countSpan = document.createElement('span');
    countSpan.className = 'tab-group-count';
    countSpan.textContent = `${group.tabs?.length || 0} tabs`;

    header.appendChild(nameSpan);
    header.appendChild(countSpan);

    const tabsList = document.createElement('div');
    tabsList.className = 'tab-list';

    if (group.tabs && group.tabs.length > 0) {
      group.tabs.forEach(tab => {
        const tabElement = this.createTabElement(tab, true);
        tabsList.appendChild(tabElement);
      });
    }

    groupDiv.appendChild(header);
    groupDiv.appendChild(tabsList);

    return groupDiv;
  }

  renderUngroupedTabs() {
    const container = this.elements.ungroupedTabsList;
    if (!container) return;

    container.innerHTML = '';

    if (this.ungroupedTabs.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>All tabs are organized</p>
        </div>
      `;
      return;
    }

    this.ungroupedTabs.forEach(tab => {
      const tabElement = this.createTabElement(tab, false);
      container.appendChild(tabElement);
    });
  }

  createTabElement(tab, isGrouped = false) {
    const tabDiv = document.createElement('div');
    tabDiv.className = 'tab-item';
    tabDiv.dataset.tabId = tab.id;

    // Favicon
    const favicon = document.createElement('img');
    favicon.className = 'tab-favicon';
    favicon.src = tab.favIconUrl || 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNiIgaGVpZ2h0PSIxNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjxwYXRoIGQ9Im0zIDkgOS03IDkgNy05IDd6Ii8+PC9zdmc+';
    favicon.onerror = () => {
      favicon.src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNiIgaGVpZ2h0PSIxNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjxwYXRoIGQ9Im0zIDkgOS03IDkgNy05IDd6Ii8+PC9zdmc+';
    };

    // Title
    const title = document.createElement('span');
    title.className = 'tab-title';
    title.textContent = tab.title || 'Untitled';
    title.title = tab.url;

    // Actions
    const actions = document.createElement('div');
    actions.className = 'tab-actions';

    if (!isGrouped) {
      const addToGroupBtn = document.createElement('button');
      addToGroupBtn.className = 'tab-action';
      addToGroupBtn.innerHTML = '📂';
      addToGroupBtn.title = 'Add to group';
      addToGroupBtn.onclick = (e) => {
        e.stopPropagation();
        this.showAddToGroupDialog(tab);
      };
      actions.appendChild(addToGroupBtn);
    }

    const closeBtn = document.createElement('button');
    closeBtn.className = 'tab-action close-btn';
    closeBtn.innerHTML = '✕';
    closeBtn.title = 'Close tab';
    closeBtn.onclick = (e) => {
      e.stopPropagation();
      this.closeTab(tab.id);
    };
    actions.appendChild(closeBtn);

    // Click to switch to tab
    tabDiv.onclick = () => {
      this.switchToTab(tab.id);
    };

    tabDiv.appendChild(favicon);
    tabDiv.appendChild(title);
    tabDiv.appendChild(actions);

    return tabDiv;
  }

  async switchToTab(tabId) {
    try {
      await chrome.tabs.update(tabId, { active: true });

      // Focus the window containing the tab
      const tab = await chrome.tabs.get(tabId);
      if (tab.windowId) {
        await chrome.windows.update(tab.windowId, { focused: true });
      }
    } catch (error) {
      console.error('Failed to switch to tab:', error);
      window.sidepanelController?.showError('Failed to switch to tab');
    }
  }

  async closeTab(tabId) {
    try {
      await chrome.tabs.remove(tabId);
      // Refresh will happen automatically via event listener
    } catch (error) {
      console.error('Failed to close tab:', error);
      window.sidepanelController?.showError('Failed to close tab');
    }
  }

  showAddToGroupDialog(tab) {
    const groupNames = this.tabGroups.map(g => g.name).filter(Boolean);

    let groupName;
    if (groupNames.length > 0) {
      const existingGroup = prompt(`Add to existing group or create new?\n\nExisting groups:\n${groupNames.join(', ')}\n\nEnter group name:`);
      groupName = existingGroup;
    } else {
      groupName = prompt('Enter group name for this tab:');
    }

    if (groupName) {
      this.addTabToGroup(tab, groupName);
    }
  }

  async addTabToGroup(tab, groupName) {
    try {
      // This would typically call a backend API to add tab to group
      // For now, we'll simulate it
      let group = this.tabGroups.find(g => g.name === groupName);

      if (!group) {
        group = {
          id: `group_${Date.now()}`,
          name: groupName,
          tabs: []
        };
        this.tabGroups.push(group);
      }

      group.tabs.push(tab);

      // Remove from ungrouped
      this.ungroupedTabs = this.ungroupedTabs.filter(t => t.id !== tab.id);

      this.renderTabGroups();
      this.renderUngroupedTabs();

      window.sidepanelController?.showSuccess(`Added "${tab.title}" to "${groupName}"`);

    } catch (error) {
      console.error('Failed to add tab to group:', error);
      window.sidepanelController?.showError('Failed to add tab to group');
    }
  }

  handleTabUpdate(data) {
    // Handle tab updates from background script
    if (data.changeInfo?.status === 'complete') {
      this.refreshTabs();
    }
  }

  updateAIState(enabled) {
    const organizeBtn = this.elements.organizeButton;
    if (organizeBtn) {
      organizeBtn.disabled = !enabled;
      organizeBtn.style.opacity = enabled ? '1' : '0.5';
      organizeBtn.title = enabled ? 'Organize tabs with AI' : 'AI is disabled';
    }
  }

  onTabActivated() {
    // Refresh data when tabs component becomes active
    this.refreshTabs();
    this.refreshTabGroups();
  }
}

// Add CSS for empty states and tab actions
const tabsCSS = `
.empty-state {
  text-align: center;
  padding: 2rem 1rem;
  color: var(--text-muted);
}

.empty-state p {
  margin-bottom: 0.5rem;
}

.empty-state-sub {
  font-size: 0.875rem;
  opacity: 0.8;
}

.tab-actions {
  display: flex;
  gap: 0.25rem;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.tab-item:hover .tab-actions {
  opacity: 1;
}

.tab-action {
  width: 20px;
  height: 20px;
  border: none;
  background: none;
  border-radius: 3px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
  transition: background-color 0.2s ease;
}

.tab-action:hover {
  background-color: var(--bg-tertiary);
}

.tab-action.close-btn:hover {
  background-color: #fee2e2;
  color: #dc2626;
}
`;

// Inject tabs CSS
const tabsStyleElement = document.createElement('style');
tabsStyleElement.textContent = tabsCSS;
document.head.appendChild(tabsStyleElement);

// Export for global access
window.TabsController = TabsController;