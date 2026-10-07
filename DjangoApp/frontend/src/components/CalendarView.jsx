import React, { useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { Box, Typography, Dialog, DialogTitle, DialogContent, DialogActions, Button } from '@mui/material';
import { useStore } from '../store/useStore';


const CalendarView = () => {
  const { tasks, hubs, updateTask, fetchTasks } = useStore();
  const [unplanTaskId, setUnplanTaskId] = useState(null);

  const baseColors = ['#ffcdd2', '#bbdefb', '#c8e6c9', '#fff9c4', '#e1bee7', '#ffe0b2'];

  const getTaskColor = (task) => {
    if (task.hub) {
      const hub = hubs.find(h => h.hub_id === task.hub);
      if (hub) return hub.color; // Direct use, no math needed!
    }
    // Fallback for standalone tasks if you store their color in DB,
    // otherwise keep your hash logic or remove it if you add a 'color' field to tasks.
    const baseColors = ['#ffadad', '#ffd6a5', '#fdffb6', '#caffbf', '#9bf6ff', '#a0c4ff'];
    let hash = 0;
    for (let i = 0; i < task.task_id.length; i++) {
      hash = task.task_id.charCodeAt(i) + ((hash << 5) - hash);
    }
    return baseColors[Math.abs(hash) % baseColors.length];
  };

  const handleDrop = (info) => {
    const taskId = info.draggedEl.dataset.taskId;
    if (!taskId) return;
    const start = info.date;
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    updateTask(taskId, { type: 'SCH', start_time: start.toISOString(), end_time: end.toISOString() }).then(() => fetchTasks());
  };

  const handleEventDrop = (info) => {
    const taskId = info.event.id;
    const start = info.event.start;
    const end = info.event.end || new Date(start.getTime() + 60 * 60 * 1000);
    updateTask(taskId, { start_time: start.toISOString(), end_time: end.toISOString() }).then(() => fetchTasks());
  };

  const handleEventResize = (info) => {
    const taskId = info.event.id;
    const start = info.event.start;
    const end = info.event.end;
    updateTask(taskId, { start_time: start.toISOString(), end_time: end.toISOString() }).then(() => fetchTasks());
  };

  const handleEventClick = (info) => {
    if (info.event.extendedProps.type === 'SCH') setUnplanTaskId(info.event.id);
  };

  const confirmUnplan = () => {
    if (unplanTaskId) {
      updateTask(unplanTaskId, { type: 'NOR', start_time: null, end_time: null }).then(() => {
        setUnplanTaskId(null);
        fetchTasks();
      });
    }
  };

  const calendarEvents = tasks.map(task => {
    if (!task || !task.task_id) return null;
    const color = getTaskColor(task);

    if (task.type === 'SCH' && task.start_time) {
      return { id: task.task_id, title: task.name, start: task.start_time, end: task.end_time, backgroundColor: color, borderColor: color, textColor: '#212121', extendedProps: { type: task.type } };
    }
    if (task.type === 'REC' && task.deadline) {
      return { id: task.task_id, title: `🔄 ${task.name}`, start: task.deadline, allDay: true, backgroundColor: color, borderColor: color, textColor: '#212121', extendedProps: { type: task.type } };
    }
    return null;
  }).filter(Boolean);

  return (
    <Box sx={{ p: 3, bgcolor: 'background.paper', borderRadius: 3, boxShadow: 1, height: '100%' }}>
      <Typography variant="h5" gutterBottom sx={{ mb: 3 }}>Calendar</Typography>
      <FullCalendar plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]} initialView="timeGridWeek" headerToolbar={{ left: 'prev,next today', center: 'title', right: 'dayGridMonth,timeGridWeek,timeGridDay' }} events={calendarEvents} editable={true} droppable={true} drop={handleDrop} eventDrop={handleEventDrop} eventResize={handleEventResize} eventClick={handleEventClick} height="80vh" />
      <Dialog open={!!unplanTaskId} onClose={() => setUnplanTaskId(null)}>
        <DialogTitle>Unplan Task?</DialogTitle>
        <DialogContent><Typography>This will remove the task from the calendar and revert it to a normal task.</Typography></DialogContent>
        <DialogActions>
          <Button onClick={() => setUnplanTaskId(null)}>Cancel</Button>
          <Button onClick={confirmUnplan} color="error" variant="contained">Unplan Task</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default CalendarView;