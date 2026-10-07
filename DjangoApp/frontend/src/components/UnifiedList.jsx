import React, { useState, useEffect, useRef } from 'react';
import { Box, Typography, Card, Checkbox, IconButton, LinearProgress, Collapse } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import AddIcon from '@mui/icons-material/Add';
import { Draggable } from '@fullcalendar/interaction';
import { useStore } from '../store/useStore';
import TaskForm from './TaskForm';

const UnifiedList = () => {
  const { hubs, tasks, toggleTaskComplete, updateTask } = useStore();
  const [expandedHubs, setExpandedHubs] = useState({});
  const listRef = useRef(null);
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [isTaskFormOpen, setIsTaskFormOpen] = useState(false);
  const [defaultHubId, setDefaultHubId] = useState('');

  useEffect(() => {
    if (listRef.current) {
      if (listRef.current._fcDraggable) listRef.current._fcDraggable.destroy();
      listRef.current._fcDraggable = new Draggable(listRef.current, {
        itemSelector: '.fc-draggable-task',
        eventData: function(eventEl) {
          return {
            taskId: eventEl.dataset.taskId,
            title: eventEl.querySelector('.task-title')?.innerText || 'Task'
          };
        }
      });
    }
    return () => { if (listRef.current && listRef.current._fcDraggable) listRef.current._fcDraggable.destroy(); };
  }, [tasks]);

  const toggleHub = (hubId) => setExpandedHubs(prev => ({ ...prev, [hubId]: !prev[hubId] }));
  const getTasksForHub = (hubId) => tasks.filter(task => task.hub === hubId);
  const getHubProgress = (hubId) => {
    const hubTasks = getTasksForHub(hubId);
    if (hubTasks.length === 0) return 0;
    return (hubTasks.filter(t => t.is_completed).length / hubTasks.length) * 100;
  };

  const formatDate = (task) => {
    const dateStr = task.type === 'SCH' ? task.start_time : (task.deadline || task.start_time);
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (task.type === 'SCH') return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')} ${String(date.getDate()).padStart(2, '0')}.${String(date.getMonth() + 1).padStart(2, '0')}`;
    return `${String(date.getDate()).padStart(2, '0')}.${String(date.getMonth() + 1).padStart(2, '0')}`;
  };

  const baseColors = ['#ffcdd2', '#bbdefb', '#c8e6c9', '#fff9c4', '#e1bee7', '#ffe0b2'];
  const lighterColors = ['#ffebee', '#e3f2fd', '#e8f5e9', '#fffde7', '#f3e5f5', '#fff3e0'];
  const grayishColors = ['#d48a8a', '#8aabd4', '#8ad49e', '#d4cf8a', '#b58ad4', '#d4a98a'];

  const getTaskColorIndex = (id) => {
    let hash = 0;
    for (let i = 0; i < id.length; i++) hash = id.charCodeAt(i) + ((hash << 5) - hash);
    return Math.abs(hash) % baseColors.length;
  };
  const getTaskBgColor = (taskId, isCompleted) => { const index = getTaskColorIndex(taskId); return isCompleted ? lighterColors[index] : baseColors[index]; };
  const getTaskCheckColor = (taskId) => { const index = getTaskColorIndex(taskId); return grayishColors[index]; };

  const handleListDragStart = (taskId) => setDraggedTaskId(taskId);

  const handleDropOnHub = (e, hubId) => {
    e.preventDefault();
    if (draggedTaskId) {
      updateTask(draggedTaskId, { hub: hubId });
      setDraggedTaskId(null);
    }
  };

  const handleDropOnStandalone = (e) => {
    e.preventDefault();
    if (draggedTaskId) {
      updateTask(draggedTaskId, { hub: null });
      setDraggedTaskId(null);
    }
  };

  const standaloneTasks = tasks.filter(task => !task.hub);

  return (
    <Box ref={listRef} sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5, height: '100%', overflowY: 'auto' }} onDragOver={(e) => e.preventDefault()} onDrop={handleDropOnStandalone}>
      {standaloneTasks.map((task) => {
        const bgColor = getTaskBgColor(task.task_id, task.is_completed);
        const checkColor = getTaskCheckColor(task.task_id);
        const textColor = task.is_completed ? checkColor : '#212121';
        return (
          <Card
            key={task.task_id}
            className="fc-draggable-task"
            data-task-id={task.task_id}
            draggable="true"
            onDragStart={() => handleListDragStart(task.task_id)}
            sx={{ bgcolor: bgColor, borderRadius: 0.5, boxShadow: 'none', border: '1px solid rgba(0,0,0,0.05)', cursor: 'grab', '&:active': { cursor: 'grabbing' }, opacity: task.type === 'SCH' ? 0.9 : 1, flexShrink: 0 }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', height: '44px', px: 1.5 }}>
              <Checkbox checked={task.is_completed} onChange={(e) => { e.stopPropagation(); toggleTaskComplete(task.task_id); }} sx={{ p: 0, color: checkColor, '&.Mui-checked': { color: checkColor } }} />
              <Box sx={{ flexGrow: 1, display: 'flex', alignItems: 'center', ml: 1, overflow: 'hidden' }}>
                <Typography className="task-title" sx={{ textDecoration: task.is_completed ? 'line-through' : 'none', color: textColor, fontSize: '0.95rem', fontWeight: 500, fontFamily: '"Roboto Mono", monospace', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{task.name}</Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', minWidth: 75, justifyContent: 'flex-end' }}>
                {task.type === 'SCH' && <AccessTimeIcon sx={{ fontSize: 14, mr: 0.5, color: textColor }} />}
                <Typography sx={{ fontSize: '0.85rem', fontWeight: 500, color: textColor, fontFamily: '"Roboto Mono", monospace' }}>{formatDate(task)}</Typography>
              </Box>
            </Box>
          </Card>
        );
      })}

      {hubs.map(hub => {
        const hubTasks = getTasksForHub(hub.hub_id);
        const progress = getHubProgress(hub.hub_id);
        return (
          <Card
            key={hub.hub_id}
            draggable="false"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => handleDropOnHub(e, hub.hub_id)}
            sx={{ bgcolor: `${hub.color}30`, borderRadius: 0.5, boxShadow: 'none', border: '1px solid rgba(0,0,0,0.05)', flexShrink: 0 }}
          >
            <Box sx={{ p: 1.5 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1, height: '32px' }}>
                <Typography sx={{ flexGrow: 1, fontWeight: 600, fontSize: '1rem', fontFamily: '"Roboto Mono", monospace' }}>{hub.name}</Typography>
                <IconButton size="small" onClick={() => { setDefaultHubId(hub.hub_id); setIsTaskFormOpen(true); }} sx={{ p: 0.2, minWidth: 28, color: '#757575', mr: 0.5 }}>
                  <AddIcon sx={{ fontSize: '1.2rem' }} />
                </IconButton>
                <IconButton size="small" onClick={() => toggleHub(hub.hub_id)} sx={{ p: 0.2, minWidth: 28, color: '#757575' }}>
                  {expandedHubs[hub.hub_id] ? <ExpandLessIcon sx={{ fontSize: '1.2rem' }} /> : <ExpandMoreIcon sx={{ fontSize: '1.2rem' }} />}
                </IconButton>
              </Box>
              <Box sx={{ mb: 1.5 }}>
                <LinearProgress variant="determinate" value={progress} sx={{ height: 12, borderRadius: 0.5, bgcolor: 'rgba(0,0,0,0.08)', '& .MuiLinearProgress-bar': { bgcolor: '#66bb6a', borderRadius: 0.5 } }} />
              </Box>
              <Collapse in={expandedHubs[hub.hub_id]} timeout="auto">
                <Box>
                  {hubTasks.map((task) => {
                    // FIX: Use lightenColor to dim the hub color for completed text, keeping it solid but not bright
                    // const completedTextColor = lightenColor(hub.color, 0.5);
                    const textColor = task.is_completed ? hub.color : '#212121';

                    return (
                      <Box
                        key={task.task_id}
                        className="fc-draggable-task"
                        data-task-id={task.task_id}
                        draggable="true"
                        onDragStart={() => handleListDragStart(task.task_id)}
                        sx={{ display: 'flex', alignItems: 'center', height: '36px', pl: 0.5, pr: 1.5, borderRadius: 0.5, cursor: 'grab', '&:hover': { bgcolor: 'rgba(0,0,0,0.03)' }, flexShrink: 0 }}
                      >
                        <Checkbox
                          checked={task.is_completed}
                          onChange={(e) => { e.stopPropagation(); toggleTaskComplete(task.task_id); }}
                          sx={{
                            p: 0,
                            color: hub.color,
                            '&.Mui-checked': { color: hub.color },
                            filter: 'saturate(0.4) brightness(1.2)'
                          }}
                        />
                        <Box sx={{ flexGrow: 1, display: 'flex', alignItems: 'center', ml: 1, overflow: 'hidden' }}>
                          <Typography
                            className="task-title"
                            sx={{
                              textDecoration: task.is_completed ? 'line-through' : 'none',
                              color: textColor,
                              fontSize: '0.9rem',
                              fontWeight: 500,
                              fontFamily: '"Roboto Mono", monospace',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis'
                            }}
                          >
                            {task.name}
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', minWidth: 75, justifyContent: 'flex-end' }}>
                          {task.type === 'SCH' && <AccessTimeIcon sx={{ fontSize: 12, mr: 0.5, color: textColor }} />}
                          <Typography sx={{ fontSize: '0.8rem', fontWeight: 500, color: textColor, fontFamily: '"Roboto Mono", monospace' }}>{formatDate(task)}</Typography>
                        </Box>
                      </Box>
                    );
                  })}
                </Box>
              </Collapse>
            </Box>
          </Card>
        );
      })}
      <TaskForm open={isTaskFormOpen} onClose={() => setIsTaskFormOpen(false)} defaultHubId={defaultHubId} />
    </Box>
  );
};

export default UnifiedList;