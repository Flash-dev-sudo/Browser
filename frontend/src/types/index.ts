// Core types for the AI Browser application

export interface Tab {
  id: string;
  url: string;
  title: string;
  favicon?: string;
  isActive: boolean;
  isLoading: boolean;
  groupId?: string;
  createdAt: Date;
  lastAccessedAt: Date;
}

export interface TabGroup {
  id: string;
  name: string;
  color: string;
  tabIds: string[];
  collapsed: boolean;
  createdAt: Date;
}

export interface Bookmark {
  id: string;
  url: string;
  title: string;
  favicon?: string;
  folderId?: string;
  createdAt: Date;
  tags: string[];
}

export interface BookmarkFolder {
  id: string;
  name: string;
  parentId?: string;
  bookmarkIds: string[];
  createdAt: Date;
}

export interface ChatMessage {
  id: string;
  content: string;
  role: 'user' | 'assistant' | 'system';
  timestamp: Date;
  contextData?: {
    currentTab?: Tab;
    selectedText?: string;
    pageContent?: string;
  };
}

export interface ChatSession {
  id: string;
  messages: ChatMessage[];
  createdAt: Date;
  lastMessageAt: Date;
  title: string;
}

export interface AIState {
  isEnabled: boolean;
  isProcessing: boolean;
  currentIntent?: string;
  permissions: {
    pageContent: boolean;
    bookmarks: boolean;
    tabs: boolean;
    notifications: boolean;
  };
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'auto';
  sidebarWidth: number;
  sidebarCollapsed: boolean;
  chatDockHeight: number;
  chatDockCollapsed: boolean;
  aiEnabled: boolean;
}

// UI Component Props
export interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  width: number;
  onWidthChange: (width: number) => void;
}

export interface ChatDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  height: number;
  onHeightChange: (height: number) => void;
}

export interface AIToggleProps {
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
  processing?: boolean;
}