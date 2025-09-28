import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { Tab, TabGroup, Bookmark, BookmarkFolder, ChatSession, AIState, AppSettings } from '../types';

interface AppState {
  // Tabs
  tabs: Tab[];
  tabGroups: TabGroup[];
  activeTabId: string | null;

  // Bookmarks
  bookmarks: Bookmark[];
  bookmarkFolders: BookmarkFolder[];

  // Chat
  chatSessions: ChatSession[];
  activeChatSessionId: string | null;

  // AI State
  aiState: AIState;

  // App Settings
  settings: AppSettings;

  // Actions
  addTab: (tab: Omit<Tab, 'id' | 'createdAt' | 'lastAccessedAt'>) => string;
  removeTab: (tabId: string) => void;
  updateTab: (tabId: string, updates: Partial<Tab>) => void;
  setActiveTab: (tabId: string) => void;
  reorderTabs: (tabIds: string[]) => void;

  addTabGroup: (group: Omit<TabGroup, 'id' | 'createdAt'>) => string;
  removeTabGroup: (groupId: string) => void;
  updateTabGroup: (groupId: string, updates: Partial<TabGroup>) => void;
  addTabToGroup: (tabId: string, groupId: string) => void;
  removeTabFromGroup: (tabId: string) => void;

  addBookmark: (bookmark: Omit<Bookmark, 'id' | 'createdAt'>) => string;
  removeBookmark: (bookmarkId: string) => void;
  updateBookmark: (bookmarkId: string, updates: Partial<Bookmark>) => void;

  addBookmarkFolder: (folder: Omit<BookmarkFolder, 'id' | 'createdAt'>) => string;
  removeBookmarkFolder: (folderId: string) => void;
  updateBookmarkFolder: (folderId: string, updates: Partial<BookmarkFolder>) => void;

  createChatSession: () => string;
  setActiveChatSession: (sessionId: string) => void;
  addMessageToSession: (sessionId: string, message: Omit<ChatSession['messages'][0], 'id' | 'timestamp'>) => void;

  updateAIState: (updates: Partial<AIState>) => void;
  toggleAI: () => void;

  updateSettings: (updates: Partial<AppSettings>) => void;
}

const generateId = () => crypto.randomUUID();

const defaultSettings: AppSettings = {
  theme: 'auto',
  sidebarWidth: 280,
  sidebarCollapsed: false,
  chatDockHeight: 300,
  chatDockCollapsed: false,
  aiEnabled: true,
};

const defaultAIState: AIState = {
  isEnabled: true,
  isProcessing: false,
  permissions: {
    pageContent: false,
    bookmarks: false,
    tabs: false,
    notifications: false,
  },
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      // Initial state
      tabs: [],
      tabGroups: [],
      activeTabId: null,
      bookmarks: [],
      bookmarkFolders: [],
      chatSessions: [],
      activeChatSessionId: null,
      aiState: defaultAIState,
      settings: defaultSettings,

      // Tab actions
      addTab: (tabData) => {
        const id = generateId();
        const tab: Tab = {
          ...tabData,
          id,
          createdAt: new Date(),
          lastAccessedAt: new Date(),
        };

        set((state) => ({
          tabs: [...state.tabs, tab],
          activeTabId: id,
        }));

        return id;
      },

      removeTab: (tabId) => {
        set((state) => {
          const tabs = state.tabs.filter(tab => tab.id !== tabId);
          const activeTabId = state.activeTabId === tabId
            ? (tabs.length > 0 ? tabs[tabs.length - 1].id : null)
            : state.activeTabId;

          // Remove tab from any groups
          const tabGroups = state.tabGroups.map(group => ({
            ...group,
            tabIds: group.tabIds.filter(id => id !== tabId),
          }));

          return { tabs, activeTabId, tabGroups };
        });
      },

      updateTab: (tabId, updates) => {
        set((state) => ({
          tabs: state.tabs.map(tab =>
            tab.id === tabId
              ? { ...tab, ...updates, lastAccessedAt: new Date() }
              : tab
          ),
        }));
      },

      setActiveTab: (tabId) => {
        set({ activeTabId: tabId });
        get().updateTab(tabId, { isActive: true });

        // Set all other tabs to inactive
        set((state) => ({
          tabs: state.tabs.map(tab => ({
            ...tab,
            isActive: tab.id === tabId,
          })),
        }));
      },

      reorderTabs: (tabIds) => {
        set((state) => {
          const tabMap = new Map(state.tabs.map(tab => [tab.id, tab]));
          const reorderedTabs = tabIds.map(id => tabMap.get(id)).filter(Boolean) as Tab[];
          return { tabs: reorderedTabs };
        });
      },

      // Tab group actions
      addTabGroup: (groupData) => {
        const id = generateId();
        const group: TabGroup = {
          ...groupData,
          id,
          createdAt: new Date(),
        };

        set((state) => ({
          tabGroups: [...state.tabGroups, group],
        }));

        return id;
      },

      removeTabGroup: (groupId) => {
        set((state) => ({
          tabGroups: state.tabGroups.filter(group => group.id !== groupId),
          tabs: state.tabs.map(tab =>
            tab.groupId === groupId ? { ...tab, groupId: undefined } : tab
          ),
        }));
      },

      updateTabGroup: (groupId, updates) => {
        set((state) => ({
          tabGroups: state.tabGroups.map(group =>
            group.id === groupId ? { ...group, ...updates } : group
          ),
        }));
      },

      addTabToGroup: (tabId, groupId) => {
        set((state) => ({
          tabs: state.tabs.map(tab =>
            tab.id === tabId ? { ...tab, groupId } : tab
          ),
          tabGroups: state.tabGroups.map(group =>
            group.id === groupId
              ? { ...group, tabIds: [...group.tabIds.filter(id => id !== tabId), tabId] }
              : group
          ),
        }));
      },

      removeTabFromGroup: (tabId) => {
        set((state) => ({
          tabs: state.tabs.map(tab =>
            tab.id === tabId ? { ...tab, groupId: undefined } : tab
          ),
          tabGroups: state.tabGroups.map(group => ({
            ...group,
            tabIds: group.tabIds.filter(id => id !== tabId),
          })),
        }));
      },

      // Bookmark actions
      addBookmark: (bookmarkData) => {
        const id = generateId();
        const bookmark: Bookmark = {
          ...bookmarkData,
          id,
          createdAt: new Date(),
        };

        set((state) => ({
          bookmarks: [...state.bookmarks, bookmark],
        }));

        return id;
      },

      removeBookmark: (bookmarkId) => {
        set((state) => ({
          bookmarks: state.bookmarks.filter(bookmark => bookmark.id !== bookmarkId),
        }));
      },

      updateBookmark: (bookmarkId, updates) => {
        set((state) => ({
          bookmarks: state.bookmarks.map(bookmark =>
            bookmark.id === bookmarkId ? { ...bookmark, ...updates } : bookmark
          ),
        }));
      },

      // Bookmark folder actions
      addBookmarkFolder: (folderData) => {
        const id = generateId();
        const folder: BookmarkFolder = {
          ...folderData,
          id,
          createdAt: new Date(),
        };

        set((state) => ({
          bookmarkFolders: [...state.bookmarkFolders, folder],
        }));

        return id;
      },

      removeBookmarkFolder: (folderId) => {
        set((state) => ({
          bookmarkFolders: state.bookmarkFolders.filter(folder => folder.id !== folderId),
          bookmarks: state.bookmarks.map(bookmark =>
            bookmark.folderId === folderId ? { ...bookmark, folderId: undefined } : bookmark
          ),
        }));
      },

      updateBookmarkFolder: (folderId, updates) => {
        set((state) => ({
          bookmarkFolders: state.bookmarkFolders.map(folder =>
            folder.id === folderId ? { ...folder, ...updates } : folder
          ),
        }));
      },

      // Chat actions
      createChatSession: () => {
        const id = generateId();
        const session: ChatSession = {
          id,
          messages: [],
          createdAt: new Date(),
          lastMessageAt: new Date(),
          title: 'New Chat',
        };

        set((state) => ({
          chatSessions: [...state.chatSessions, session],
          activeChatSessionId: id,
        }));

        return id;
      },

      setActiveChatSession: (sessionId) => {
        set({ activeChatSessionId: sessionId });
      },

      addMessageToSession: (sessionId, messageData) => {
        const messageId = generateId();
        const message = {
          ...messageData,
          id: messageId,
          timestamp: new Date(),
        };

        set((state) => ({
          chatSessions: state.chatSessions.map(session =>
            session.id === sessionId
              ? {
                  ...session,
                  messages: [...session.messages, message],
                  lastMessageAt: new Date(),
                  title: session.messages.length === 0 && messageData.role === 'user'
                    ? messageData.content.slice(0, 50) + (messageData.content.length > 50 ? '...' : '')
                    : session.title,
                }
              : session
          ),
        }));
      },

      // AI actions
      updateAIState: (updates) => {
        set((state) => ({
          aiState: { ...state.aiState, ...updates },
        }));
      },

      toggleAI: () => {
        set((state) => ({
          aiState: { ...state.aiState, isEnabled: !state.aiState.isEnabled },
          settings: { ...state.settings, aiEnabled: !state.aiState.isEnabled },
        }));
      },

      // Settings actions
      updateSettings: (updates) => {
        set((state) => ({
          settings: { ...state.settings, ...updates },
        }));
      },
    }),
    {
      name: 'ai-browser-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        tabs: state.tabs,
        tabGroups: state.tabGroups,
        bookmarks: state.bookmarks,
        bookmarkFolders: state.bookmarkFolders,
        chatSessions: state.chatSessions,
        aiState: state.aiState,
        settings: state.settings,
      }),
    }
  )
);