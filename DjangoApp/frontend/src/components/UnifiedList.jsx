import React, { useMemo, useState } from 'react';
import { Box, Checkbox, IconButton, LinearProgress } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import AutorenewIcon from '@mui/icons-material/Autorenew';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { useStore } from '../store/useStore';
import { useI18n } from '../i18n';
import { toneFor, darken } from '../utils/colors';
import { fmtPlanned, isDeadlineUrgent } from '../utils/datetime';
import { MONO, ACCENT, SLIDER_GREEN } from '../theme/theme';
import TaskForm from './TaskForm';

const RED = '#d32f2f';

const byPos = (a, b) => a.position - b.position;

// `entries` ({ type: 'task' | 'hub', id }) without `entry`, with `entry` put before/after `targetId`.
const insertNear = (entries, entry, targetId, zone) => {
  const list = entries.filter((e) => e.id !== entry.id);
  const i = list.findIndex((e) => e.id === targetId);
  list.splice(i < 0 ? list.length : zone === 'after' ? i + 1 : i, 0, entry);
  return list;
};
const FAR = Number.POSITIVE_INFINITY;
const dl = (iso) => (iso ? new Date(iso).getTime() : FAR);

const lineShadow = (zone, color = ACCENT) =>
  zone === 'before' ? `0 -4px 0 0 ${color}` : zone === 'after' ? `0 4px 0 0 ${color}` : 'none';

// Right side of a card: repeat arrows (recurring), clock + planned time, deadline.
// A deadline 3 days away or closer (or already passed) is red.
function RightMeta({ task, color, small }) {
  const { fmtShort } = useI18n();
  const fs = small ? '0.8rem' : '0.85rem';
  const urgent = task.deadline && !task.is_completed && isDeadlineUrgent(task.deadline);
  if (!task.deadline && !task.start_time && task.type !== 'REC') return null;
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0, ml: 1, color, fontFamily: MONO, fontSize: fs, fontWeight: 500 }}>
      {task.type === 'REC' && <AutorenewIcon sx={{ fontSize: small ? 14 : 16 }} />}
      {task.start_time && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <AccessTimeIcon sx={{ fontSize: small ? 12 : 14 }} />
          {fmtPlanned(task.start_time)}
        </Box>
      )}
      {task.deadline && (
        <Box sx={{ color: urgent ? RED : color, fontWeight: urgent ? 700 : 500, textDecoration: task.is_completed ? 'line-through' : 'none' }}>{fmtShort(task.deadline)}</Box>
      )}
    </Box>
  );
}

export default function UnifiedList() {
  const { t } = useI18n();
  const hubs = useStore((s) => s.hubs);
  const tasks = useStore((s) => s.tasks);
  const view = useStore((s) => s.view);
  const reorder = useStore((s) => s.reorder);
  const drag = useStore((s) => s.drag);
  const setDrag = useStore((s) => s.setDrag);
  const openTask = useStore((s) => s.openTask);
  const openHub = useStore((s) => s.openHub);
  const toggleTaskComplete = useStore((s) => s.toggleTaskComplete);

  const [collapsed, setCollapsed] = useState({}); // hubs are open by default
  const [indicator, setIndicator] = useState(null); // { key, zone }
  const [taskFormHub, setTaskFormHub] = useState(null);

  // Everything in the custom (position) order; used for drops.
  const posTop = useMemo(
    () => [
      ...tasks.filter((x) => !x.hub).map((x) => ({ kind: 'task', id: x.task_id, position: x.position, task: x })),
      ...hubs.map((h) => ({ kind: 'hub', id: h.hub_id, position: h.position, hub: h })),
    ].sort(byPos),
    [tasks, hubs],
  );
  const posInside = (hubId) =>
    tasks.filter((x) => x.hub === hubId).map((x) => ({ id: x.task_id, position: x.position, task: x })).sort(byPos);

  const showTask = (x) => view.recurring || x.type !== 'REC';
  // A hub counts as done when it is marked so or when every task inside it is completed.
  const hubDone = (h) => {
    const inner = tasks.filter((x) => x.hub === h.hub_id);
    return h.is_completed || (inner.length > 0 && inner.every((x) => x.is_completed));
  };
  const cmp = (a, b) => (a === b ? 0 : a < b ? -1 : 1);

  // What is displayed: filters + chosen sort. Tasks never leave their hub.
  const insideShown = (hubId) => {
    const list = posInside(hubId).filter((x) => showTask(x.task));
    if (view.sort === 'urgency') {
      // completed tasks go last, the rest by deadline
      list.sort((a, b) => cmp(a.task.is_completed, b.task.is_completed) || cmp(dl(a.task.deadline), dl(b.task.deadline)) || a.position - b.position);
    }
    return list.map((x) => x.task);
  };
  const topItems = useMemo(() => {
    let list = posTop.filter((i) => (i.kind === 'hub' ? view.hubs : showTask(i.task)));
    if (view.sort === 'urgency') {
      // a hub is as urgent as its hub deadline or its earliest task deadline
      const urgency = (i) =>
        i.kind === 'hub'
          ? Math.min(dl(i.hub.deadline), ...tasks.filter((x) => x.hub === i.id && showTask(x) && !x.is_completed).map((x) => dl(x.deadline)))
          : dl(i.task.deadline);
      const done = (i) => (i.kind === 'hub' ? hubDone(i.hub) : i.task.is_completed);
      // completed tasks and completed hubs go last, the rest by urgency
      list = list
        .map((i) => ({ i, u: urgency(i), d: done(i) }))
        .sort((a, b) => cmp(a.d, b.d) || cmp(a.u, b.u) || a.i.position - b.i.position)
        .map((x) => x.i);
    } else if (view.sort === 'hubsFirst' || view.sort === 'tasksFirst') {
      const first = view.sort === 'hubsFirst' ? 'hub' : 'task';
      list = [...list.filter((i) => i.kind === first), ...list.filter((i) => i.kind !== first)];
    }
    return list;
  }, [posTop, tasks, view]); // eslint-disable-line

  // --- drag & drop ---
  const finishDrag = () => { setDrag(null); setIndicator(null); };

  const startDrag = (e, kind, id, imageEl) => {
    e.stopPropagation();
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
    if (imageEl) e.dataTransfer.setDragImage(imageEl, 16, 16);
    setDrag({ kind, id });
  };

  const hover = (e, key, zone) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    setIndicator((prev) => (prev && prev.key === key && prev.zone === zone ? prev : { key, zone }));
  };

  const halves = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    return e.clientY - r.top < r.height / 2 ? 'before' : 'after';
  };

  const hubZone = (e) => {
    if (drag.kind === 'hub') return halves(e);
    const r = e.currentTarget.getBoundingClientRect();
    const y = e.clientY - r.top;
    if (y < 10) return 'before';
    if (y > r.height - 10) return 'after';
    return 'into'; // dropped on the hub itself: the task goes inside it
  };

  const entriesTop = () => posTop.map((i) => ({ type: i.kind, id: i.id }));
  const entriesInside = (hubId) => posInside(hubId).map((x) => ({ type: 'task', id: x.id }));

  // Saves `entries` as the whole order of one list (hubId = null: the top level): positions
  // become 0, 1, 2, ... and tasks are moved into that hub. Only what changed is sent.
  const saveOrder = (entries, hubId) => {
    const out = { tasks: [], hubs: [] };
    entries.forEach((e, position) => {
      if (e.type === 'hub') {
        if (hubs.find((h) => h.hub_id === e.id)?.position !== position) out.hubs.push({ id: e.id, position });
      } else {
        const cur = tasks.find((x) => x.task_id === e.id);
        if (cur && (cur.position !== position || (cur.hub || null) !== hubId)) out.tasks.push({ id: e.id, position, hub: hubId });
      }
    });
    reorder(out);
  };

  const dropOn = (e, target, zone) => {
    e.preventDefault();
    e.stopPropagation();
    const dragged = drag;
    finishDrag();
    if (!dragged) return;
    const { id } = dragged;
    const me = { type: dragged.kind, id };
    const topWithoutMe = entriesTop().filter((x) => x.id !== id);

    if (dragged.kind === 'task') {
      if (!tasks.some((x) => x.task_id === id)) return;
      if (target.type === 'end') {
        saveOrder([...topWithoutMe, me], null);
      } else if (target.type === 'top') {
        const it = target.item;
        if (it.id === id) return;
        if (it.kind === 'hub' && zone === 'into') {
          saveOrder([...entriesInside(it.id).filter((x) => x.id !== id), me], it.id);
          setCollapsed((c) => ({ ...c, [it.id]: false }));
        } else {
          saveOrder(insertNear(entriesTop(), me, it.id, zone), null);
        }
      } else if (target.type === 'row') {
        if (target.task.task_id === id) return;
        saveOrder(insertNear(entriesInside(target.hubId), me, target.task.task_id, zone), target.hubId);
      }
    } else if (target.type === 'end') {
      saveOrder([...topWithoutMe, me], null);
    } else if (target.type === 'top' && target.item.id !== id) {
      saveOrder(insertNear(entriesTop(), me, target.item.id, zone === 'into' ? 'after' : zone), null);
    }
  };

  const isDragging = (id) => drag?.id === id;

  // --- rendering ---
  const renderTask = (task) => {
    const tone = toneFor(task.color, task.is_completed);
    const key = `top:${task.task_id}`;
    return (
      <Box
        key={task.task_id}
        draggable
        onDragStart={(e) => startDrag(e, 'task', task.task_id, e.currentTarget)}
        onDragEnd={finishDrag}
        onDragOver={(e) => drag && drag.id !== task.task_id && hover(e, key, halves(e))}
        onDrop={(e) => drag && indicator && dropOn(e, { type: 'top', item: { kind: 'task', id: task.task_id } }, halves(e))}
        onClick={() => openTask(task.task_id)}
        sx={{
          display: 'flex', alignItems: 'center', gap: 0.5, px: 1, py: 0.25, borderRadius: '5px', minHeight: 44,
          bgcolor: tone.bg, color: tone.text, cursor: 'grab', opacity: isDragging(task.task_id) ? 0.35 : 1,
          boxShadow: indicator?.key === key ? lineShadow(indicator.zone) : 'none',
        }}
      >
        <Checkbox
          checked={task.is_completed}
          onClick={(e) => e.stopPropagation()}
          onChange={() => toggleTaskComplete(task.task_id)}
          sx={{ color: tone.accent, '&.Mui-checked': { color: tone.accent } }}
        />
        <Box sx={{ minWidth: 0, flexGrow: 1, fontFamily: MONO, textDecoration: task.is_completed ? 'line-through' : 'none', overflowWrap: 'anywhere' }}>
          {task.name}
        </Box>
        <RightMeta task={task} color={tone.text} />
      </Box>
    );
  };

  const renderHub = (hub) => {
    const key = `top:${hub.hub_id}`;
    const all = posInside(hub.hub_id).map((x) => x.task);
    const items = insideShown(hub.hub_id);
    const done = all.filter((x) => x.is_completed).length;
    const isOpen = !collapsed[hub.hub_id];
    const text = '#212121';
    const accent = darken(hub.color, 0.4);
    const ind = indicator?.key === key ? indicator.zone : null;
    const finished = hubDone(hub);
    const hubUrgent = hub.deadline && !finished && isDeadlineUrgent(hub.deadline);

    return (
      <Box
        key={hub.hub_id}
        data-hub-card
        onDragOver={(e) => drag && drag.id !== hub.hub_id && hover(e, key, hubZone(e))}
        onDrop={(e) => drag && indicator && dropOn(e, { type: 'top', item: { kind: 'hub', id: hub.hub_id } }, hubZone(e))}
        sx={{
          bgcolor: hub.color, color: text, borderRadius: '5px', overflow: 'visible',
          opacity: isDragging(hub.hub_id) ? 0.35 : 1,
          boxShadow: ind && ind !== 'into' ? lineShadow(ind) : 'none',
          outline: ind === 'into' ? `2px solid ${ACCENT}` : 'none', outlineOffset: 2,
        }}
      >
        <Box
          draggable
          onDragStart={(e) => startDrag(e, 'hub', hub.hub_id, e.currentTarget.closest('[data-hub-card]'))}
          onDragEnd={finishDrag}
          onClick={() => openHub(hub.hub_id)}
          sx={{ display: 'flex', alignItems: 'center', gap: 0.5, px: 2, py: 1, cursor: 'grab' }}
        >
          <Box sx={{ flexGrow: 1, minWidth: 0, fontFamily: MONO, fontWeight: 600, overflowWrap: 'anywhere' }}>{hub.name}</Box>
          {hub.deadline && (
            <RightMeta task={{ deadline: hub.deadline, is_completed: finished }} color={hubUrgent ? RED : text} small />
          )}
          <IconButton size="small" onClick={(e) => { e.stopPropagation(); setTaskFormHub(hub.hub_id); }} sx={{ color: accent }}>
            <AddIcon fontSize="small" />
          </IconButton>
          <IconButton
            size="small"
            onClick={(e) => { e.stopPropagation(); setCollapsed((c) => ({ ...c, [hub.hub_id]: isOpen })); }}
            sx={{ color: accent }}
          >
            <ExpandMoreIcon sx={{ transition: 'transform .2s', transform: isOpen ? 'rotate(180deg)' : 'none' }} />
          </IconButton>
        </Box>

        {hub.is_slider && (
          <Box sx={{ px: 2, pb: 1.25, display: 'flex', alignItems: 'center', gap: 1 }}>
            <LinearProgress
              variant="determinate"
              value={all.length ? (done / all.length) * 100 : 0}
              sx={{
                flexGrow: 1, height: 14, borderRadius: '5px', bgcolor: 'rgba(255,255,255,0.55)',
                boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.12)',
                '& .MuiLinearProgress-bar': { bgcolor: SLIDER_GREEN, borderRadius: '5px' },
              }}
            />
            <Box sx={{ fontFamily: MONO, fontSize: '0.8rem', fontWeight: 600, minWidth: 28, textAlign: 'right' }}>{done}/{all.length}</Box>
          </Box>
        )}

        {isOpen && (
          <Box sx={{ px: 1, pb: 1, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
            {items.length === 0 && (
              <Box sx={{ px: 1.5, py: 1, fontSize: '0.85rem', opacity: 0.7 }}>{t('dropHere')}</Box>
            )}
            {items.map((task) => {
              // inside a hub a task is drawn with the hub's color; its own color is untouched
              const rowKey = `row:${task.task_id}`;
              const rowInd = indicator?.key === rowKey ? indicator.zone : null;
              return (
                <Box
                  key={task.task_id}
                  draggable
                  onDragStart={(e) => startDrag(e, 'task', task.task_id, e.currentTarget)}
                  onDragEnd={finishDrag}
                  onDragOver={(e) => drag?.kind === 'task' && drag.id !== task.task_id && hover(e, rowKey, halves(e))}
                  onDrop={(e) => drag?.kind === 'task' && indicator && dropOn(e, { type: 'row', task, hubId: hub.hub_id }, halves(e))}
                  onClick={(e) => { e.stopPropagation(); openTask(task.task_id); }}
                  sx={{
                    display: 'flex', alignItems: 'center', gap: 0.5, pl: 0.5, pr: 1, borderRadius: '5px', minHeight: 38,
                    bgcolor: task.is_completed ? 'transparent' : 'rgba(255,255,255,0.28)', color: task.is_completed ? darken(hub.color, 0.42) : text,
                    cursor: 'grab', opacity: isDragging(task.task_id) ? 0.35 : 1,
                    boxShadow: rowInd === 'before' ? 'inset 0 3px 0 0 #fff' : rowInd === 'after' ? 'inset 0 -3px 0 0 #fff' : 'none',
                  }}
                >
                  <Checkbox
                    size="small"
                    checked={task.is_completed}
                    onClick={(e) => e.stopPropagation()}
                    onChange={() => toggleTaskComplete(task.task_id)}
                    sx={{ color: accent, '&.Mui-checked': { color: accent } }}
                  />
                  <Box sx={{ minWidth: 0, flexGrow: 1, py: 0.5, fontFamily: MONO, fontSize: '0.95rem', textDecoration: task.is_completed ? 'line-through' : 'none', overflowWrap: 'anywhere' }}>
                    {task.name}
                  </Box>
                  <RightMeta task={task} color={task.is_completed ? darken(hub.color, 0.42) : text} small />
                </Box>
              );
            })}
          </Box>
        )}
      </Box>
    );
  };

  return (
    <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5, minHeight: '100%', boxSizing: 'border-box' }}>
      {topItems.map((it) => (it.kind === 'hub' ? renderHub(it.hub) : renderTask(it.task)))}

      {/* Empty space below the list: dropping here moves the item to the end, outside any hub. */}
      <Box
        onDragOver={(e) => drag && hover(e, 'end', 'end')}
        onDrop={(e) => drag && dropOn(e, { type: 'end' }, 'end')}
        sx={{
          flexGrow: 1, minHeight: 64, borderRadius: '5px',
          borderTop: indicator?.key === 'end' ? `3px solid ${ACCENT}` : '3px solid transparent',
        }}
      />

      <TaskForm open={Boolean(taskFormHub)} defaultHubId={taskFormHub} onClose={() => setTaskFormHub(null)} />
    </Box>
  );
}
