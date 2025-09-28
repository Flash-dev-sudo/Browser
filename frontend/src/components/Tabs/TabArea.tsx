import React from 'react';
import { Box, IconButton, Tooltip, useTheme } from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DndContext,
  DragEndEvent,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  closestCenter,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  horizontalListSortingStrategy,
} from '@dnd-kit/sortable';
import { useAppStore } from '../../stores/appStore';
import TabItem from './TabItem';

const TabArea: React.FC = () => {
  const theme = useTheme();
  const { tabs, addTab, reorderTabs } = useAppStore();

  const sensors = useSensors(
    useSensor(MouseSensor, {
      activationConstraint: {
        distance: 10,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 250,
        tolerance: 5,
      },
    })
  );

  const handleNewTab = () => {
    addTab({
      url: 'https://www.google.com',
      title: 'New Tab',
      isActive: true,
      isLoading: false,
    });
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = tabs.findIndex(tab => tab.id === active.id);
      const newIndex = tabs.findIndex(tab => tab.id === over.id);

      const reorderedTabIds = arrayMove(tabs.map(tab => tab.id), oldIndex, newIndex);
      reorderTabs(reorderedTabIds);
    }
  };

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        backgroundColor: theme.palette.background.paper,
        borderBottom: `1px solid ${theme.palette.border?.light}`,
        minHeight: 48,
        maxHeight: 48,
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {/* Scrollable Tab Container */}
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          overflowX: 'auto',
          overflowY: 'hidden',
          scrollbarWidth: 'none',
          '&::-webkit-scrollbar': {
            display: 'none',
          },
          '&::-webkit-scrollbar-track': {
            display: 'none',
          },
          '&::-webkit-scrollbar-thumb': {
            display: 'none',
          },
        }}
      >
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={tabs.map(tab => tab.id)}
            strategy={horizontalListSortingStrategy}
          >
            <Box
              sx={{
                display: 'flex',
                minWidth: 'fit-content',
                height: 48,
              }}
            >
              <AnimatePresence mode="popLayout" initial={false}>
                {tabs.map((tab) => (
                  <motion.div
                    key={tab.id}
                    layout
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: 'auto' }}
                    exit={{ opacity: 0, width: 0 }}
                    transition={{
                      duration: 0.2,
                      ease: 'easeInOut',
                    }}
                  >
                    <TabItem tab={tab} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </Box>
          </SortableContext>
        </DndContext>
      </Box>

      {/* New Tab Button */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          px: 1,
          borderLeft: `1px solid ${theme.palette.border?.light}`,
        }}
      >
        <Tooltip title="New Tab" arrow>
          <IconButton
            onClick={handleNewTab}
            size="small"
            sx={{
              width: 32,
              height: 32,
              borderRadius: 1,
              color: theme.palette.text.secondary,
              '&:hover': {
                backgroundColor: theme.palette.action.hover,
                color: theme.palette.text.primary,
              },
            }}
          >
            <AddIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      {/* Gradient fade for overflow indication */}
      <Box
        sx={{
          position: 'absolute',
          right: 60,
          top: 0,
          bottom: 0,
          width: 20,
          background: `linear-gradient(to right, transparent, ${theme.palette.background.paper})`,
          pointerEvents: 'none',
          opacity: tabs.length > 6 ? 1 : 0,
          transition: 'opacity 0.2s ease',
        }}
      />
    </Box>
  );
};

export default TabArea;