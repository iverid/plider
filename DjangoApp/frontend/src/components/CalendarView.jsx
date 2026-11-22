import React, { useMemo, useRef, useState } from 'react';
import { Box } from '@mui/material';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import ruLocale from '@fullcalendar/core/locales/ru';
import { useStore } from '../store/useStore';
import { useLang } from '../i18n';
import { ACCENT } from '../theme/theme';
import { toDateStr } from '../utils/datetime';
import { occurrences } from '../utils/recurrence';

const HOUR = 60 * 60 * 1000;

export default function CalendarView() {
  const tasks = useStore((s) => s.tasks);
  const hubs = useStore((s) => s.hubs);
  const drag = useStore((s) => s.drag);
  const setDrag = useStore((s) => s.setDrag);
  const updateTask = useStore((s) => s.updateTask);
  const openTask = useStore((s) => s.openTask);
  const lang = useLang((s) => s.lang);

  const rootRef = useRef(null);
  const [isOver, setIsOver] = useState(false);
  const [range, setRange] = useState(null); // visible range reported by FullCalendar

  const hubColor = useMemo(() => Object.fromEntries(hubs.map((h) => [h.hub_id, h.color])), [hubs]);

  // Scheduled (SCH) tasks are one event. Recurring (REC) tasks are drawn every N interval
  // (Раз в N ...) from their start (or deadline, or creation date) through the visible range.
  // A task inside a hub is drawn with the hub's color (its own color stays untouched).
  const events = useMemo(() => {
    const out = [];
    tasks.forEach((t) => {
      const color = (t.hub && hubColor[t.hub]) || t.color;
      const base = {
        title: (t.type === 'REC' ? '↻ ' : '') + t.name,
        backgroundColor: color,
        borderColor: color,
        textColor: '#212121',
        classNames: t.is_completed ? ['task-done'] : [],
        extendedProps: { taskId: t.task_id, type: t.type },
      };
      if (t.type === 'REC') {
        if (!range) return;
        const timed = t.start_time && t.end_time;
        const anchor = new Date(timed ? t.start_time : t.deadline || t.created_at);
        if (!timed) anchor.setHours(0, 0, 0, 0);
        const duration = timed ? new Date(t.end_time) - new Date(t.start_time) : 0;
        occurrences(anchor, t.reccur_num, t.reccur_unit, duration, range.start, range.end).forEach(({ k, start }) => {
          out.push(
            timed
              ? { ...base, id: `${t.task_id}@${k}`, start, end: new Date(start.getTime() + duration) }
              : { ...base, id: `${t.task_id}@${k}`, start: toDateStr(start), allDay: true, editable: false },
          );
        });
      } else if (t.start_time && t.end_time) {
        out.push({ ...base, id: t.task_id, start: t.start_time, end: t.end_time });
      }
    });
    return out;
  }, [tasks, hubColor, range]);

  const saveTimes = (info) => {
    const { start, end } = info.event;
    if (!start) return info.revert();
    const taskId = info.event.extendedProps.taskId;
    const length = end ? end.getTime() - start.getTime() : HOUR;
    let newStart = start;
    // Moving one occurrence of a recurring task shifts the whole series by the same amount.
    const task = tasks.find((x) => x.task_id === taskId);
    if (task?.type === 'REC' && task.start_time && info.oldEvent?.start) {
      newStart = new Date(new Date(task.start_time).getTime() + (start.getTime() - info.oldEvent.start.getTime()));
    }
    updateTask(taskId, {
      start_time: newStart.toISOString(),
      end_time: new Date(newStart.getTime() + length).toISOString(),
    });
  };

  // An event dragged out of the calendar and released over the task list is unscheduled.
  const onEventDragStop = (info) => {
    const { clientX, clientY } = info.jsEvent;
    const el = document.elementFromPoint(clientX, clientY);
    if (el?.closest('[data-task-list]')) {
      const patch = { start_time: null, end_time: null };
      // a recurring task taken off the calendar becomes a normal task
      if (info.event.extendedProps.type === 'REC') Object.assign(patch, { reccur_num: null, reccur_unit: null });
      updateTask(info.event.extendedProps.taskId, patch);
    }
  };

  // Figure out which day/time slot is under the pointer from FullCalendar's DOM.
  const dateAtPoint = (x, y) => {
    const day = document
      .elementsFromPoint(x, y)
      .find((el) => el.hasAttribute?.('data-date') && (el.classList.contains('fc-timegrid-col') || el.classList.contains('fc-daygrid-day')));
    if (!day) return null;
    const [yy, mm, dd] = day.getAttribute('data-date').split('-').map(Number);
    let h = 9;
    let m = 0;
    if (day.classList.contains('fc-timegrid-col')) {
      const lane = [...rootRef.current.querySelectorAll('.fc-timegrid-slot-lane')].find((l) => {
        const r = l.getBoundingClientRect();
        return y >= r.top && y < r.bottom;
      });
      const time = lane?.getAttribute('data-time');
      if (time) [h, m] = time.split(':').map(Number);
    }
    return new Date(yy, mm - 1, dd, h, m);
  };

  // A task dropped from the list becomes scheduled (SCH): the server derives that from start/end.
  const onDrop = (e) => {
    e.preventDefault();
    setIsOver(false);
    const dragged = drag;
    setDrag(null);
    if (!dragged || dragged.kind !== 'task') return;
    const start = dateAtPoint(e.clientX, e.clientY);
    if (!start) return;
    const task = useStore.getState().tasks.find((x) => x.task_id === dragged.id);
    if (!task) return;
    let duration = HOUR;
    if (task.start_time && task.end_time) {
      const d = new Date(task.end_time) - new Date(task.start_time);
      if (d > 0) duration = d; // an already scheduled task keeps its length
    }
    updateTask(dragged.id, {
      start_time: start.toISOString(),
      end_time: new Date(start.getTime() + duration).toISOString(),
    });
  };

  const canDrop = drag?.kind === 'task';

  return (
    <Box
      ref={rootRef}
      onDragOver={(e) => { if (canDrop) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; setIsOver(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setIsOver(false); }}
      onDrop={(e) => canDrop && onDrop(e)}
      sx={{
        height: '100%', p: 2, boxSizing: 'border-box', bgcolor: '#fff',
        outline: canDrop && isOver ? `3px dashed ${ACCENT}` : '3px dashed transparent', outlineOffset: -6,
      }}
    >
      <FullCalendar
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        locale={lang === 'ru' ? ruLocale : 'en'}
        firstDay={1}
        initialView="timeGridWeek"
        headerToolbar={{ left: 'prev,next today', center: 'title', right: 'dayGridMonth,timeGridWeek,timeGridDay' }}
        height="100%"
        nowIndicator
        allDaySlot
        editable
        eventAllow={(span) => !span.allDay} // scheduled tasks always keep a time
        events={events}
        datesSet={(info) => setRange((r) => (r && r.start.getTime() === info.start.getTime() && r.end.getTime() === info.end.getTime() ? r : { start: info.start, end: info.end }))}
        eventClick={(info) => openTask(info.event.extendedProps.taskId)}
        eventDrop={saveTimes}
        eventResize={saveTimes}
        eventDragStop={onEventDragStop}
      />
    </Box>
  );
}
