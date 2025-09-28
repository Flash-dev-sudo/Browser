import React from 'react';
import { Box, Typography, useTheme, Paper, Button } from '@mui/material';
import { motion } from 'framer-motion';
import { useAppStore } from '../../stores/appStore';
import {
  Language as WebIcon,
  Add as AddIcon,
  Public as PublicIcon,
} from '@mui/icons-material';

const WebView: React.FC = () => {
  const theme = useTheme();
  const { tabs, activeTabId, addTab } = useAppStore();

  const activeTab = tabs.find(tab => tab.id === activeTabId);

  const handleNewTab = () => {
    addTab({
      url: 'https://www.google.com',
      title: 'New Tab',
      isActive: true,
      isLoading: false,
    });
  };

  // If no active tab, show new tab page
  if (!activeTab) {
    return (
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.palette.background.default,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Background Pattern */}
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            opacity: 0.03,
            backgroundImage: `radial-gradient(circle at 1px 1px, ${theme.palette.text.primary} 1px, transparent 0)`,
            backgroundSize: '20px 20px',
          }}
        />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <Paper
            elevation={1}
            sx={{
              p: 4,
              textAlign: 'center',
              maxWidth: 400,
              backgroundColor: theme.palette.background.paper,
              border: `1px solid ${theme.palette.border?.light}`,
            }}
          >
            <Box
              sx={{
                mb: 3,
                color: theme.palette.primary.main,
              }}
            >
              <WebIcon sx={{ fontSize: 64 }} />
            </Box>

            <Typography variant="h5" gutterBottom sx={{ fontWeight: 600 }}>
              Welcome to AI Browser
            </Typography>

            <Typography variant="body1" color="textSecondary" paragraph>
              Your intelligent browsing companion. Start by creating a new tab or let AI help you navigate the web.
            </Typography>

            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleNewTab}
              sx={{
                mt: 2,
                borderRadius: 2,
                textTransform: 'none',
                fontWeight: 500,
              }}
            >
              New Tab
            </Button>
          </Paper>
        </motion.div>
      </Box>
    );
  }

  // Show web content simulation
  return (
    <Box
      sx={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        backgroundColor: theme.palette.background.paper,
        border: `1px solid ${theme.palette.border?.light}`,
        borderRadius: 1,
        m: 1,
        overflow: 'hidden',
      }}
    >
      {/* Loading Bar */}
      {activeTab.isLoading && (
        <Box
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 3,
            backgroundColor: theme.palette.background.default,
            zIndex: 1000,
          }}
        >
          <motion.div
            initial={{ width: '0%' }}
            animate={{ width: '100%' }}
            transition={{ duration: 1, ease: 'easeOut' }}
            style={{
              height: '100%',
              backgroundColor: theme.palette.primary.main,
              borderRadius: '0 2px 2px 0',
            }}
          />
        </Box>
      )}

      {/* Simulated Web Content */}
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          p: 4,
        }}
      >
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: activeTab.isLoading ? 0.5 : 1 }}
          transition={{ duration: 0.3 }}
        >
          <Box
            sx={{
              textAlign: 'center',
              color: theme.palette.text.secondary,
            }}
          >
            <PublicIcon sx={{ fontSize: 48, mb: 2 }} />

            <Typography variant="h6" gutterBottom>
              {activeTab.title}
            </Typography>

            <Typography variant="body2" color="textSecondary" paragraph>
              {activeTab.url}
            </Typography>

            <Typography variant="body2" color="textSecondary">
              This is a simulation of web content. In a real implementation,
              this would be a webview or iframe rendering the actual webpage.
            </Typography>
          </Box>
        </motion.div>
      </Box>
    </Box>
  );
};

export default WebView;