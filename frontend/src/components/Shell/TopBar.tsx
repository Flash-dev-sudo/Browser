import React, { useState, useEffect } from 'react';
import {
  Box,
  TextField,
  IconButton,
  Tooltip,
  Typography,
  useTheme,
  InputAdornment,
  Paper,
} from '@mui/material';
import {
  ArrowBack as BackIcon,
  ArrowForward as ForwardIcon,
  Refresh as RefreshIcon,
  Home as HomeIcon,
  Search as SearchIcon,
  Lock as LockIcon,
  Public as PublicIcon,
  Star as StarIcon,
  StarBorder as StarBorderIcon,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useAppStore } from '../../stores/appStore';

const TopBar: React.FC = () => {
  const theme = useTheme();
  const { tabs, activeTabId, updateTab, addBookmark, bookmarks } = useAppStore();
  const [addressBarValue, setAddressBarValue] = useState('');
  const [isSecure, setIsSecure] = useState(false);

  const activeTab = tabs.find(tab => tab.id === activeTabId);

  useEffect(() => {
    if (activeTab) {
      setAddressBarValue(activeTab.url);
      setIsSecure(activeTab.url.startsWith('https://'));
    }
  }, [activeTab]);

  const handleAddressBarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setAddressBarValue(event.target.value);
  };

  const handleAddressBarSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (activeTabId && addressBarValue.trim()) {
      let url = addressBarValue.trim();

      // Simple URL validation and formatting
      if (!url.match(/^https?:\/\//)) {
        if (url.includes('.') && !url.includes(' ')) {
          url = `https://${url}`;
        } else {
          // Treat as search query
          url = `https://www.google.com/search?q=${encodeURIComponent(url)}`;
        }
      }

      updateTab(activeTabId, {
        url: url,
        isLoading: true,
        title: 'Loading...'
      });

      // Simulate loading completion
      setTimeout(() => {
        updateTab(activeTabId, {
          isLoading: false,
          title: getDomainFromUrl(url) || 'New Tab'
        });
      }, 1000);
    }
  };

  const getDomainFromUrl = (url: string): string => {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname.replace('www.', '');
    } catch {
      return url;
    }
  };

  const handleBackClick = () => {
    console.log('Navigate back');
  };

  const handleForwardClick = () => {
    console.log('Navigate forward');
  };

  const handleRefreshClick = () => {
    if (activeTabId) {
      updateTab(activeTabId, { isLoading: true });
      setTimeout(() => {
        updateTab(activeTabId, { isLoading: false });
      }, 500);
    }
  };

  const handleHomeClick = () => {
    if (activeTabId) {
      updateTab(activeTabId, {
        url: 'https://www.google.com',
        title: 'Google',
        isLoading: true,
      });
      setAddressBarValue('https://www.google.com');

      setTimeout(() => {
        updateTab(activeTabId, { isLoading: false });
      }, 500);
    }
  };

  const handleToggleBookmark = () => {
    if (!activeTab) return;

    const isBookmarked = bookmarks.some(bookmark => bookmark.url === activeTab.url);

    if (isBookmarked) {
      // Remove bookmark logic would go here
      console.log('Remove bookmark');
    } else {
      addBookmark({
        url: activeTab.url,
        title: activeTab.title,
        favicon: activeTab.favicon,
        tags: [],
      });
    }
  };

  const isBookmarked = activeTab ? bookmarks.some(bookmark => bookmark.url === activeTab.url) : false;

  return (
    <Paper
      elevation={0}
      sx={{
        display: 'flex',
        alignItems: 'center',
        padding: theme.spacing(1),
        gap: 1,
        borderBottom: `1px solid ${theme.palette.border?.light}`,
        backgroundColor: theme.palette.background.paper,
        borderRadius: 0,
      }}
    >
      {/* Navigation Controls */}
      <Box sx={{ display: 'flex', gap: 0.5 }}>
        <Tooltip title="Back" arrow>
          <span>
            <IconButton
              onClick={handleBackClick}
              disabled={!activeTab}
              size="small"
              sx={{
                '&:hover': { backgroundColor: theme.palette.action.hover },
              }}
            >
              <BackIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>

        <Tooltip title="Forward" arrow>
          <span>
            <IconButton
              onClick={handleForwardClick}
              disabled={!activeTab}
              size="small"
              sx={{
                '&:hover': { backgroundColor: theme.palette.action.hover },
              }}
            >
              <ForwardIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>

        <Tooltip title="Refresh" arrow>
          <span>
            <IconButton
              onClick={handleRefreshClick}
              disabled={!activeTab}
              size="small"
              sx={{
                '&:hover': { backgroundColor: theme.palette.action.hover },
              }}
            >
              <motion.div
                animate={{ rotate: activeTab?.isLoading ? 360 : 0 }}
                transition={{
                  duration: 1,
                  repeat: activeTab?.isLoading ? Infinity : 0,
                  ease: 'linear',
                }}
              >
                <RefreshIcon fontSize="small" />
              </motion.div>
            </IconButton>
          </span>
        </Tooltip>

        <Tooltip title="Home" arrow>
          <IconButton
            onClick={handleHomeClick}
            size="small"
            sx={{
              '&:hover': { backgroundColor: theme.palette.action.hover },
            }}
          >
            <HomeIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      {/* Address Bar */}
      <Box sx={{ flex: 1, maxWidth: 800, mx: 2 }}>
        <form onSubmit={handleAddressBarSubmit}>
          <TextField
            fullWidth
            size="small"
            value={addressBarValue}
            onChange={handleAddressBarChange}
            placeholder="Search or enter address..."
            variant="outlined"
            disabled={!activeTab}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  {activeTab && (
                    <Tooltip title={isSecure ? 'Secure connection' : 'Not secure'} arrow>
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        {isSecure ? (
                          <LockIcon
                            fontSize="small"
                            sx={{ color: theme.palette.success?.main || theme.palette.primary.main }}
                          />
                        ) : (
                          <PublicIcon
                            fontSize="small"
                            sx={{ color: theme.palette.text.secondary }}
                          />
                        )}
                      </Box>
                    </Tooltip>
                  )}
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    type="submit"
                    size="small"
                    disabled={!activeTab || !addressBarValue.trim()}
                    sx={{
                      '&:hover': { backgroundColor: theme.palette.action.hover },
                    }}
                  >
                    <SearchIcon fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ),
              sx: {
                backgroundColor: theme.palette.background.default,
                borderRadius: theme.shape.borderRadius + 'px',
                '&:hover': {
                  backgroundColor: theme.palette.background.paper,
                },
                '&.Mui-focused': {
                  backgroundColor: theme.palette.background.paper,
                },
              },
            }}
            sx={{
              '& .MuiOutlinedInput-root': {
                '& fieldset': {
                  borderColor: 'transparent',
                },
                '&:hover fieldset': {
                  borderColor: theme.palette.border?.main,
                },
                '&.Mui-focused fieldset': {
                  borderColor: theme.palette.primary.main,
                  borderWidth: 2,
                },
              },
            }}
          />
        </form>
      </Box>

      {/* Page Actions */}
      <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
        {activeTab && (
          <>
            <Tooltip title={isBookmarked ? 'Remove from bookmarks' : 'Add to bookmarks'} arrow>
              <IconButton
                onClick={handleToggleBookmark}
                size="small"
                sx={{
                  color: isBookmarked ? theme.palette.primary.main : theme.palette.text.secondary,
                  '&:hover': {
                    backgroundColor: theme.palette.action.hover,
                    color: theme.palette.primary.main,
                  },
                }}
              >
                {isBookmarked ? <StarIcon fontSize="small" /> : <StarBorderIcon fontSize="small" />}
              </IconButton>
            </Tooltip>

            {/* Page Info */}
            <Box sx={{ ml: 1, display: 'flex', alignItems: 'center', minWidth: 0 }}>
              {activeTab.favicon && (
                <img
                  src={activeTab.favicon}
                  alt=""
                  style={{
                    width: 16,
                    height: 16,
                    marginRight: 8,
                    borderRadius: 2,
                  }}
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              )}
              <Typography
                variant="body2"
                sx={{
                  color: theme.palette.text.secondary,
                  fontSize: '0.75rem',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: 150,
                }}
              >
                {activeTab.isLoading ? 'Loading...' : getDomainFromUrl(activeTab.url)}
              </Typography>
            </Box>
          </>
        )}
      </Box>
    </Paper>
  );
};

export default TopBar;