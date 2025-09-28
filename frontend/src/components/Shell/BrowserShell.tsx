import React from 'react';
import { Box, useTheme } from '@mui/material';
import { motion } from 'framer-motion';
import { useAppStore } from '../../stores/appStore';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import TabArea from '../Tabs/TabArea';
import ChatDock from '../Chat/ChatDock';
import WebView from './WebView';

const BrowserShell: React.FC = () => {
  const theme = useTheme();
  const { settings, updateSettings } = useAppStore();

  const handleSidebarResize = (width: number) => {
    updateSettings({ sidebarWidth: width });
  };

  const handleSidebarToggle = () => {
    updateSettings({ sidebarCollapsed: !settings.sidebarCollapsed });
  };

  const handleChatDockResize = (height: number) => {
    updateSettings({ chatDockHeight: height });
  };

  const handleChatDockToggle = () => {
    updateSettings({ chatDockCollapsed: !settings.chatDockCollapsed });
  };

  return (
    <Box
      sx={{
        display: 'flex',
        height: '100vh',
        backgroundColor: theme.palette.background.default,
        fontFamily: theme.typography.fontFamily,
      }}
    >
      {/* Sidebar */}
      <motion.div
        initial={false}
        animate={{
          width: settings.sidebarCollapsed ? 60 : settings.sidebarWidth,
        }}
        transition={{
          duration: 0.25,
          ease: 'easeInOut',
        }}
        style={{
          height: '100vh',
          flexShrink: 0,
          borderRight: `1px solid ${theme.palette.border?.light}`,
          backgroundColor: theme.palette.background.sidebar,
        }}
      >
        <Sidebar
          collapsed={settings.sidebarCollapsed}
          onToggleCollapse={handleSidebarToggle}
          width={settings.sidebarWidth}
          onWidthChange={handleSidebarResize}
        />
      </motion.div>

      {/* Main Content Area */}
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Top Bar */}
        <TopBar />

        {/* Tab Area */}
        <TabArea />

        {/* Content Area with WebView and Chat Dock */}
        <Box
          sx={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* WebView - Main browsing area */}
          <Box
            sx={{
              flex: 1,
              display: 'flex',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <WebView />
          </Box>

          {/* Chat Dock */}
          {!settings.chatDockCollapsed && (
            <motion.div
              initial={false}
              animate={{
                height: settings.chatDockHeight,
              }}
              transition={{
                duration: 0.25,
                ease: 'easeInOut',
              }}
              style={{
                borderTop: `1px solid ${theme.palette.border?.light}`,
                backgroundColor: theme.palette.background.paper,
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <ChatDock
                collapsed={settings.chatDockCollapsed}
                onToggleCollapse={handleChatDockToggle}
                height={settings.chatDockHeight}
                onHeightChange={handleChatDockResize}
              />
            </motion.div>
          )}
        </Box>
      </Box>

      {/* Chat Dock Toggle Button when collapsed */}
      {settings.chatDockCollapsed && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          style={{
            position: 'fixed',
            bottom: 20,
            right: 20,
            zIndex: 1000,
          }}
        >
          <Box
            onClick={handleChatDockToggle}
            sx={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              backgroundColor: theme.palette.primary.main,
              color: theme.palette.primary.contrastText,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: theme.shadows[3],
              transition: 'all 0.2s ease',
              '&:hover': {
                transform: 'translateY(-2px)',
                boxShadow: theme.shadows[4],
              },
            }}
          >
            💬
          </Box>
        </motion.div>
      )}
    </Box>
  );
};

export default BrowserShell;