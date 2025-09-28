import React, { useState } from 'react';
import { Box, IconButton, Typography, Tooltip, useTheme } from '@mui/material';
import { Close as CloseIcon, Public as PublicIcon } from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Tab } from '../../types';
import { useAppStore } from '../../stores/appStore';

interface TabItemProps {
  tab: Tab;
}

const TabItem: React.FC<TabItemProps> = ({ tab }) => {
  const theme = useTheme();
  const [isHovered, setIsHovered] = useState(false);
  const { setActiveTab, removeTab, activeTabId } = useAppStore();

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: tab.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 1000 : 'auto',
    opacity: isDragging ? 0.8 : 1,
  };

  const isActive = tab.id === activeTabId;

  const handleTabClick = () => {
    if (!isDragging) {
      setActiveTab(tab.id);
    }
  };

  const handleCloseClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    removeTab(tab.id);
  };

  const getDomainFromUrl = (url: string): string => {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname.replace('www.', '');
    } catch {
      return url;
    }
  };

  const getTabWidth = () => {
    const baseWidth = 200;
    const minWidth = 120;
    const maxWidth = 280;

    // Adjust width based on content
    return Math.min(maxWidth, Math.max(minWidth, baseWidth));
  };

  return (
    <Box
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={handleTabClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      sx={{
        display: 'flex',
        alignItems: 'center',
        height: 48,
        width: getTabWidth(),
        minWidth: 120,
        maxWidth: 280,
        position: 'relative',
        cursor: 'pointer',
        backgroundColor: isActive
          ? theme.palette.background.paper
          : theme.palette.background.default,
        borderRight: `1px solid ${theme.palette.border?.light}`,
        transition: 'all 0.2s ease',
        '&:hover': {
          backgroundColor: isActive
            ? theme.palette.background.paper
            : theme.palette.action.hover,
        },
        ...(isActive && {
          '&::after': {
            content: '""',
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: 2,
            backgroundColor: theme.palette.primary.main,
            borderRadius: '1px 1px 0 0',
          },
        }),
      }}
    >
      {/* Tab Content */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          flex: 1,
          minWidth: 0,
          px: 2,
          gap: 1,
        }}
      >
        {/* Favicon or Loading indicator */}
        <Box
          sx={{
            width: 16,
            height: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          {tab.isLoading ? (
            <motion.div
              animate={{ rotate: 360 }}
              transition={{
                duration: 1,
                repeat: Infinity,
                ease: 'linear',
              }}
              style={{
                width: 12,
                height: 12,
                border: `2px solid ${theme.palette.primary.main}`,
                borderTopColor: 'transparent',
                borderRadius: '50%',
              }}
            />
          ) : tab.favicon ? (
            <img
              src={tab.favicon}
              alt=""
              style={{
                width: 16,
                height: 16,
                borderRadius: 2,
              }}
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          ) : (
            <PublicIcon
              sx={{
                fontSize: 14,
                color: theme.palette.text.secondary,
              }}
            />
          )}
        </Box>

        {/* Tab Title */}
        <Typography
          variant="body2"
          sx={{
            flex: 1,
            minWidth: 0,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            fontSize: '0.8rem',
            fontWeight: isActive ? 500 : 400,
            color: isActive
              ? theme.palette.text.primary
              : theme.palette.text.secondary,
            userSelect: 'none',
          }}
        >
          {tab.title || getDomainFromUrl(tab.url) || 'New Tab'}
        </Typography>

        {/* Close Button */}
        <Box
          sx={{
            opacity: isHovered || isActive ? 1 : 0,
            transition: 'opacity 0.2s ease',
            ml: 1,
          }}
        >
          <Tooltip title="Close Tab" arrow>
            <IconButton
              onClick={handleCloseClick}
              size="small"
              sx={{
                width: 20,
                height: 20,
                padding: 0,
                borderRadius: '50%',
                color: theme.palette.text.secondary,
                '&:hover': {
                  backgroundColor: theme.palette.error.light,
                  color: theme.palette.error.contrastText,
                },
              }}
            >
              <CloseIcon sx={{ fontSize: 12 }} />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* Drag Handle Indicator */}
      {isDragging && (
        <Box
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: theme.palette.primary.main + '20',
            border: `2px solid ${theme.palette.primary.main}`,
            borderRadius: 1,
            pointerEvents: 'none',
          }}
        />
      )}
    </Box>
  );
};

export default TabItem;