import React, { useState } from 'react';
import {
  Box,
  IconButton,
  Tabs,
  Tab,
  Typography,
  useTheme,
  Divider,
  Tooltip,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Tab as TabIcon,
  Bookmark as BookmarkIcon,
  Folder as SpacesIcon,
  Settings as SettingsIcon,
  Psychology as AIIcon,
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import { SidebarProps } from '../../types';
import TabList from '../Tabs/TabList';
import BookmarkList from '../Bookmarks/BookmarkList';
import AIToggle from '../AI/AIToggle';
import { useAppStore } from '../../stores/appStore';

interface SidebarTabPanelProps {
  children?: React.ReactNode;
  value: number;
  index: number;
  collapsed: boolean;
}

const SidebarTabPanel: React.FC<SidebarTabPanelProps> = ({
  children,
  value,
  index,
  collapsed,
}) => {
  return (
    <AnimatePresence mode="wait">
      {value === index && !collapsed && (
        <motion.div
          key={index}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
          style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  width,
}) => {
  const theme = useTheme();
  const [selectedTab, setSelectedTab] = useState(0);
  const { aiState, toggleAI } = useAppStore();

  const sidebarTabs = [
    { label: 'Tabs', icon: <TabIcon />, component: <TabList /> },
    { label: 'Bookmarks', icon: <BookmarkIcon />, component: <BookmarkList /> },
    { label: 'Spaces', icon: <SpacesIcon />, component: <Box p={2}><Typography variant="body2" color="textSecondary">Spaces coming soon...</Typography></Box> },
  ];

  const handleTabChange = (_: React.SyntheticEvent, newValue: number) => {
    if (collapsed) {
      onToggleCollapse();
    }
    setSelectedTab(newValue);
  };

  return (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: theme.palette.background.sidebar,
        position: 'relative',
        transition: 'all 0.25s ease',
      }}
    >
      {/* Header */}
      <Box
        sx={{
          p: collapsed ? 1 : 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'space-between',
          borderBottom: `1px solid ${theme.palette.border?.light}`,
          minHeight: 64,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Tooltip title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'} arrow>
            <IconButton
              onClick={onToggleCollapse}
              size="small"
              sx={{
                color: theme.palette.text.primary,
                '&:hover': {
                  backgroundColor: theme.palette.action.hover,
                },
              }}
            >
              <MenuIcon />
            </IconButton>
          </Tooltip>

          <AnimatePresence>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: 'auto' }}
                exit={{ opacity: 0, width: 0 }}
                transition={{ duration: 0.2 }}
              >
                <Typography variant="h6" sx={{ fontWeight: 600, ml: 1 }}>
                  AI Browser
                </Typography>
              </motion.div>
            )}
          </AnimatePresence>
        </Box>

        {/* AI Toggle in header */}
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.2 }}
            >
              <AIToggle
                enabled={aiState.isEnabled}
                onToggle={toggleAI}
                processing={aiState.isProcessing}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Collapsed AI Toggle */}
        {collapsed && (
          <Box sx={{ position: 'absolute', top: 70, left: '50%', transform: 'translateX(-50%)' }}>
            <Tooltip title={aiState.isEnabled ? 'AI Enabled' : 'AI Disabled'} arrow placement="right">
              <IconButton
                onClick={toggleAI}
                size="small"
                sx={{
                  color: aiState.isEnabled ? theme.palette.primary.main : theme.palette.text.disabled,
                  '&:hover': {
                    backgroundColor: theme.palette.action.hover,
                  },
                }}
              >
                <AIIcon />
              </IconButton>
            </Tooltip>
          </Box>
        )}
      </Box>

      {/* Navigation Tabs */}
      {!collapsed && (
        <Box
          sx={{
            borderBottom: `1px solid ${theme.palette.border?.light}`,
            '& .MuiTabs-root': {
              minHeight: 48,
            },
            '& .MuiTab-root': {
              minHeight: 48,
              textTransform: 'none',
              fontWeight: 500,
              fontSize: '0.875rem',
              color: theme.palette.text.secondary,
              '&.Mui-selected': {
                color: theme.palette.primary.main,
                fontWeight: 600,
              },
            },
            '& .MuiTabs-indicator': {
              backgroundColor: theme.palette.primary.main,
              height: 2,
              borderRadius: 1,
            },
          }}
        >
          <Tabs
            value={selectedTab}
            onChange={handleTabChange}
            variant="fullWidth"
          >
            {sidebarTabs.map((tab, index) => (
              <Tab
                key={index}
                icon={tab.icon}
                iconPosition="start"
                label={tab.label}
                sx={{
                  '& .MuiSvgIcon-root': {
                    fontSize: '1.2rem',
                    marginRight: 1,
                  },
                }}
              />
            ))}
          </Tabs>
        </Box>
      )}

      {/* Collapsed Navigation Icons */}
      {collapsed && (
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 1,
            py: 2,
          }}
        >
          {sidebarTabs.map((tab, index) => (
            <Tooltip key={index} title={tab.label} arrow placement="right">
              <IconButton
                onClick={() => handleTabChange({} as React.SyntheticEvent, index)}
                size="small"
                sx={{
                  color: selectedTab === index ? theme.palette.primary.main : theme.palette.text.secondary,
                  backgroundColor: selectedTab === index ? theme.palette.primary.light + '20' : 'transparent',
                  '&:hover': {
                    backgroundColor: theme.palette.action.hover,
                  },
                }}
              >
                {tab.icon}
              </IconButton>
            </Tooltip>
          ))}
        </Box>
      )}

      {/* Tab Content */}
      <Box sx={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {sidebarTabs.map((tab, index) => (
          <SidebarTabPanel
            key={index}
            value={selectedTab}
            index={index}
            collapsed={collapsed}
          >
            {tab.component}
          </SidebarTabPanel>
        ))}
      </Box>

      {/* Footer */}
      {!collapsed && (
        <>
          <Divider />
          <Box
            sx={{
              p: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <Typography variant="caption" color="textSecondary">
              v1.0.0-alpha
            </Typography>
            <Tooltip title="Settings" arrow>
              <IconButton size="small">
                <SettingsIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
        </>
      )}

      {/* Resize Handle */}
      {!collapsed && (
        <Box
          sx={{
            position: 'absolute',
            right: 0,
            top: 0,
            bottom: 0,
            width: 4,
            cursor: 'ew-resize',
            backgroundColor: 'transparent',
            '&:hover': {
              backgroundColor: theme.palette.primary.main + '40',
            },
            transition: 'background-color 0.2s ease',
          }}
          onMouseDown={(e) => {
            e.preventDefault();
            const startX = e.clientX;
            const startWidth = width;

            const handleMouseMove = (moveEvent: MouseEvent) => {
              const newWidth = Math.max(240, Math.min(400, startWidth + (moveEvent.clientX - startX)));
              // onWidthChange(newWidth); // Commented out for now to avoid constant updates
            };

            const handleMouseUp = () => {
              document.removeEventListener('mousemove', handleMouseMove);
              document.removeEventListener('mouseup', handleMouseUp);
            };

            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
          }}
        />
      )}
    </Box>
  );
};

export default Sidebar;