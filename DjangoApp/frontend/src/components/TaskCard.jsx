import React, { useEffect, useRef, useState } from 'react';
import { Dialog, Box, IconButton } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import BackspaceOutlinedIcon from '@mui/icons-material/BackspaceOutlined';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import CachedIcon from '@mui/icons-material/Cached';
import FolderOpenOutlinedIcon from '@mui/icons-material/FolderOpenOutlined';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import ArrowRightAltIcon from '@mui/icons-material/ArrowRightAlt';
import { useStore } from '../store/useStore';
import { useI18n } from '../i18n';
import { TASK_PALETTE } from '../theme/palettes';
import { MONO } from '../theme/theme';
import { isoToParts, partsToDate, toDateStr, toTimeStr } from '../utils/datetime';
import {
  ColorDot, DeadlineIcon, PickerChip, SelectChip, dialogPaper, textInputSx, MUTED,
} from './ui';
import MarkdownNotes from './MarkdownNotes';

const HOUR = 60 * 60 * 1000;
const UNITS = ['D', 'W', 'M', 'Y'];
const NUM_OPTIONS = Array.from({ length: 31 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }));

const initialDraft = (task) => {
  const dl = isoToParts(task.deadline);
  const st = isoToParts(task.start_time);
  const en = isoToParts(task.end_time);
  return {
    name: task.name, color: task.color, notes: task.notes || '',
    hub: task.hub || '',
    dDate: dl.date, dTime: dl.time,
    sDate: st.date, sTime: st.time, eDate: en.date, eTime: en.time,
    num: task.reccur_num > 0 ? String(task.reccur_num) : '',
    unit: task.reccur_unit || 'W',
  };
};

// Draft -> API patch. The server derives the task type (NOR / SCH / REC) from it:
// times filled in -> scheduled, recurrence filled in -> recurring.
const draftToPatch = (d, defaultName) => {
  const patch = {
    color: d.color,
    notes: d.notes,
    hub: d.hub || null,
    deadline: d.dDate ? partsToDate(d.dDate, d.dTime || '09:00').toISOString() : null,
    reccur_num: d.num ? Number(d.num) : null, // NULL = not recurring
    reccur_unit: d.num ? d.unit || 'W' : null,
    start_time: null,
    end_time: null,
  };
  patch.name = d.name.trim() || defaultName; // blank name -> "Задача"
  if (d.sDate) {
    const start = partsToDate(d.sDate, d.sTime || '09:00');
    let end = partsToDate(d.eDate || d.sDate, d.eTime || d.sTime || '10:00');
    if (!(end > start)) end = new Date(start.getTime() + HOUR);
    patch.start_time = start.toISOString();
    patch.end_time = end.toISOString();
  }
  return patch;
};

function Row({ icon, children, onClear, canClear, alignTop }) {
  return (
    <Box sx={{ display: 'flex', alignItems: alignTop ? 'flex-start' : 'center', gap: 1.5, mb: 1.25 }}>
      <Box sx={{ width: 36, display: 'flex', justifyContent: 'center', color: MUTED, flexShrink: 0, pt: alignTop ? 0.5 : 0 }}>{icon}</Box>
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>{children}</Box>
      <IconButton
        size="small"
        onClick={onClear}
        disabled={!canClear}
        sx={{ color: MUTED, visibility: canClear ? 'visible' : 'hidden', alignSelf: alignTop ? 'flex-start' : 'center' }}
      >
        <BackspaceOutlinedIcon />
      </IconButton>
    </Box>
  );
}

function TaskCardInner({ task, onClose }) {
  const { t, fmtDate, fmtTime, unitLabel } = useI18n();
  const hubs = useStore((s) => s.hubs);
  const updateTask = useStore((s) => s.updateTask);
  const deleteTask = useStore((s) => s.deleteTask);

  const [draft, setDraft] = useState(() => initialDraft(task));
  const draftRef = useRef(draft);
  const dirty = useRef(false);
  const timer = useRef(null);

  const flush = () => {
    clearTimeout(timer.current);
    if (dirty.current) {
      dirty.current = false;
      updateTask(task.task_id, draftToPatch(draftRef.current, t('defaultTask')));
    }
  };

  // Save shortly after the last change, and always when the card closes.
  const update = (partial) => {
    const next = { ...draftRef.current, ...partial };
    draftRef.current = next;
    dirty.current = true;
    setDraft(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 500);
  };
  useEffect(() => () => flush(), []); // eslint-disable-line

  const close = () => { flush(); onClose(); };

  const remove = () => {
    if (window.confirm(t('confirmDeleteTask'))) {
      dirty.current = false;
      clearTimeout(timer.current);
      deleteTask(task.task_id);
      onClose();
    }
  };

  // --- deadline ---
  const setDeadlineDate = (v) => (v ? update({ dDate: v, dTime: draft.dTime || '09:00' }) : update({ dDate: '', dTime: '' }));
  const setDeadlineTime = (v) => update({ dDate: draft.dDate || toDateStr(new Date()), dTime: v || '09:00' });

  // --- schedule (start -> end) ---
  const hasSchedule = Boolean(draft.sDate);
  const clearSchedule = () => update({ sDate: '', sTime: '', eDate: '', eTime: '' });
  const setStart = (date, time) => {
    const start = partsToDate(date, time);
    let duration = HOUR;
    if (draft.sDate && draft.eDate) {
      const diff = partsToDate(draft.eDate, draft.eTime) - partsToDate(draft.sDate, draft.sTime);
      if (diff > 0) duration = diff; // moving the start keeps the duration
    }
    const end = new Date(start.getTime() + duration);
    update({ sDate: date, sTime: time, eDate: toDateStr(end), eTime: toTimeStr(end) });
  };
  const setEnd = (date, time) => {
    const start = partsToDate(draft.sDate, draft.sTime);
    let end = partsToDate(date, time);
    if (!(end > start)) end = new Date(start.getTime() + HOUR);
    update({ eDate: toDateStr(end), eTime: toTimeStr(end) });
  };
  const today = toDateStr(new Date());
  const onStartDate = (v) => (v ? setStart(v, draft.sTime || '09:00') : clearSchedule());
  const onStartTime = (v) => setStart(draft.sDate || today, v || '09:00');
  const onEndDate = (v) => (hasSchedule ? v && setEnd(v, draft.eTime) : v && setStart(v, '09:00'));
  const onEndTime = (v) => (hasSchedule ? v && setEnd(draft.eDate, v) : v && setStart(today, '09:00'));

  // --- recurrence: "Раз в N <interval>" ---
  const hasRec = Boolean(draft.num);
  const unitOptions = UNITS.map((u) => ({ value: u, label: unitLabel(Number(draft.num) || 1, u) }));
  const onNum = (v) => update({ num: v });
  const onUnit = (v) => update({ unit: v, num: draft.num || '1' });

  const hubOptions = [{ value: '', label: '' }, ...hubs.map((h) => ({ value: h.hub_id, label: h.name }))];
  const centered = { justifySelf: 'center' };

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
        <Box sx={{ fontFamily: MONO, fontSize: '1.3rem', color: '#000' }}>{t('task')}</Box>
        <IconButton size="small" onClick={close} sx={{ color: MUTED }}><CloseIcon /></IconButton>
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
        <ColorDot color={draft.color} onChange={(c) => update({ color: c })} palette={TASK_PALETTE} size={36} />
        <Box
          component="input"
          placeholder={t('name')}
          value={draft.name}
          onChange={(e) => update({ name: e.target.value })}
          sx={textInputSx}
        />
      </Box>

      {/* Deadline */}
      <Row icon={<DeadlineIcon />} canClear={Boolean(draft.dDate)} onClear={() => setDeadlineDate('')}>
        <Box sx={{ display: 'flex', gap: 0.75 }}>
          <PickerChip type="date" value={draft.dDate} onChange={setDeadlineDate} display={draft.dDate && fmtDate(draft.dDate)} placeholder={t('deadline')} />
          <PickerChip type="time" value={draft.dDate ? draft.dTime : ''} onChange={setDeadlineTime} display={draft.dTime && fmtTime(draft.dTime)} placeholder={t('time')} />
        </Box>
      </Row>

      {/* Planned time: filling it in makes the task scheduled (SCH). Start and end blocks are
          centered, each time under its own date. */}
      <Row icon={<AccessTimeIcon />} alignTop canClear={hasSchedule} onClear={clearSchedule}>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', rowGap: 1, columnGap: 1 }}>
          <PickerChip type="date" value={draft.sDate} onChange={onStartDate} display={draft.sDate && fmtDate(draft.sDate)} placeholder={t('start')} sx={centered} />
          <ArrowRightAltIcon sx={{ color: MUTED }} />
          <PickerChip type="date" value={draft.eDate} onChange={onEndDate} display={draft.eDate && fmtDate(draft.eDate)} placeholder={t('end')} sx={centered} />
          <PickerChip type="time" value={draft.sTime} onChange={onStartTime} display={draft.sTime && fmtTime(draft.sTime)} placeholder={t('time')} sx={centered} />
          <span />
          <PickerChip type="time" value={draft.eTime} onChange={onEndTime} display={draft.eTime && fmtTime(draft.eTime)} placeholder={t('time')} sx={centered} />
        </Box>
      </Row>

      {/* Recurrence: "Раз в [N] [interval]". Filling it in makes the task recurring (REC). */}
      <Row icon={<CachedIcon />} canClear={hasRec} onClear={() => update({ num: '', unit: 'W' })}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, fontFamily: MONO, fontSize: '1rem', color: hasRec ? '#616161' : '#bdbdbd' }}>
          <span>{t('every')}</span>
          <SelectChip value={draft.num} onChange={onNum} options={[{ value: '', label: '—' }, ...NUM_OPTIONS]} placeholder="—" />
          <SelectChip value={hasRec ? draft.unit : ''} onChange={onUnit} options={[{ value: '', label: '—' }, ...unitOptions]} placeholder="—" />
        </Box>
      </Row>

      {/* Hub */}
      <Row icon={<FolderOpenOutlinedIcon />} canClear={Boolean(draft.hub)} onClear={() => update({ hub: '' })}>
        <SelectChip
          value={draft.hub}
          onChange={(v) => update({ hub: v })}
          options={hubOptions}
          placeholder={t('noHub')}
          sx={{ display: 'flex', py: 1.25, px: 2, borderRadius: '5px' }}
        />
      </Row>

      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 1.5, mb: 0.75 }}>
        <Box sx={{ fontFamily: MONO, fontSize: '1.15rem', color: '#616161' }}>{t('notes')}</Box>
        <IconButton size="small" onClick={remove} sx={{ color: '#d04a4a' }}><DeleteOutlinedIcon /></IconButton>
      </Box>
      <MarkdownNotes value={draft.notes} onChange={(v) => update({ notes: v })} />
    </Box>
  );
}

export default function TaskCard() {
  const openTaskId = useStore((s) => s.openTaskId);
  const closeTask = useStore((s) => s.closeTask);
  const task = useStore((s) => s.tasks.find((x) => x.task_id === s.openTaskId));

  return (
    <Dialog
      open={Boolean(task)}
      onClose={closeTask}
      maxWidth={false}
      transitionDuration={{ enter: 150, exit: 0 }}
      slotProps={{ paper: { sx: dialogPaper } }}
    >
      {/* key: fresh draft for every task that gets opened */}
      {task && <TaskCardInner key={openTaskId} task={task} onClose={closeTask} />}
    </Dialog>
  );
}
