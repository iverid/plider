import React, { useEffect, useRef, useState } from 'react';
import { Dialog, Box, IconButton, LinearProgress } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import BackspaceOutlinedIcon from '@mui/icons-material/BackspaceOutlined';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import { useStore } from '../store/useStore';
import { useI18n } from '../i18n';
import { HUB_PALETTE } from '../theme/palettes';
import { MONO, SLIDER_GREEN } from '../theme/theme';
import { isoToParts, partsToDate, toDateStr } from '../utils/datetime';
import { ColorDot, DeadlineIcon, PickerChip, SquareCheck, dialogPaper, textInputSx, MUTED } from './ui';
import MarkdownNotes from './MarkdownNotes';

// Hub card: color, name, deadline, notes. Progress is read-only: it only moves when
// the hub's tasks are completed.
function HubCardInner({ hub, onClose }) {
  const { t, fmtDate, fmtTime } = useI18n();
  const updateHub = useStore((s) => s.updateHub);
  const deleteHub = useStore((s) => s.deleteHub);
  const tasks = useStore((s) => s.tasks);
  const inside = tasks.filter((x) => x.hub === hub.hub_id);
  const done = inside.filter((x) => x.is_completed).length;

  const dl = isoToParts(hub.deadline);
  const [draft, setDraft] = useState({ name: hub.name, color: hub.color, notes: hub.notes || '', isSlider: hub.is_slider, dDate: dl.date, dTime: dl.time });
  const draftRef = useRef(draft);
  const dirty = useRef(false);
  const timer = useRef(null);

  const flush = () => {
    clearTimeout(timer.current);
    if (!dirty.current) return;
    dirty.current = false;
    const d = draftRef.current;
    const patch = {
      color: d.color,
      notes: d.notes,
      is_slider: d.isSlider,
      deadline: d.dDate ? partsToDate(d.dDate, d.dTime || '09:00').toISOString() : null,
    };
    patch.name = d.name.trim() || t('defaultHub'); // blank name -> "Хаб"
    updateHub(hub.hub_id, patch);
  };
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
    if (window.confirm(t('confirmDeleteHub', { n: inside.length }))) {
      dirty.current = false;
      clearTimeout(timer.current);
      deleteHub(hub.hub_id);
      onClose();
    }
  };

  const setDate = (v) => (v ? update({ dDate: v, dTime: draft.dTime || '09:00' }) : update({ dDate: '', dTime: '' }));
  const setTime = (v) => update({ dDate: draft.dDate || toDateStr(new Date()), dTime: v || '09:00' });

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
        <Box sx={{ fontFamily: MONO, fontSize: '1.3rem', color: '#000' }}>{t('hub')}</Box>
        <IconButton size="small" onClick={close} sx={{ color: MUTED }}><CloseIcon /></IconButton>
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
        <ColorDot color={draft.color} onChange={(c) => update({ color: c })} palette={HUB_PALETTE} size={36} />
        <Box component="input" placeholder={t('name')} value={draft.name} onChange={(e) => update({ name: e.target.value })} sx={textInputSx} />
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
        <Box sx={{ width: 36, display: 'flex', justifyContent: 'center', color: MUTED }}><DeadlineIcon /></Box>
        <Box sx={{ display: 'flex', gap: 0.75, flexGrow: 1 }}>
          <PickerChip type="date" value={draft.dDate} onChange={setDate} display={draft.dDate && fmtDate(draft.dDate)} placeholder={t('deadline')} />
          <PickerChip type="time" value={draft.dDate ? draft.dTime : ''} onChange={setTime} display={draft.dTime && fmtTime(draft.dTime)} placeholder={t('time')} />
        </Box>
        <IconButton size="small" onClick={() => setDate('')} disabled={!draft.dDate} sx={{ color: MUTED, visibility: draft.dDate ? 'visible' : 'hidden' }}>
          <BackspaceOutlinedIcon />
        </IconButton>
      </Box>

      <Box sx={{ mb: 1.5 }}>
        <SquareCheck checked={draft.isSlider} onChange={(v) => update({ isSlider: v })} label={t('showProgress')} />
      </Box>

      {draft.isSlider && (
        <Box sx={{ mb: 1.5 }}>
          <Box sx={{ fontFamily: MONO, fontSize: '0.8rem', color: '#757575', mb: 0.5 }}>
            {t('progress')}: {done}/{inside.length}
          </Box>
          <LinearProgress
            variant="determinate" value={inside.length ? (done / inside.length) * 100 : 0}
            sx={{ height: 12, borderRadius: '5px', bgcolor: 'rgba(0,0,0,0.1)', '& .MuiLinearProgress-bar': { bgcolor: SLIDER_GREEN, borderRadius: '5px' } }}
          />
        </Box>
      )}

      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 1.5, mb: 0.75 }}>
        <Box sx={{ fontFamily: MONO, fontSize: '1.15rem', color: '#616161' }}>{t('notes')}</Box>
        <IconButton size="small" onClick={remove} sx={{ color: '#d04a4a' }}><DeleteOutlinedIcon /></IconButton>
      </Box>
      <MarkdownNotes value={draft.notes} onChange={(v) => update({ notes: v })} />
    </Box>
  );
}

export default function HubCard() {
  const openHubId = useStore((s) => s.openHubId);
  const closeHub = useStore((s) => s.closeHub);
  const hub = useStore((s) => s.hubs.find((h) => h.hub_id === s.openHubId));
  return (
    <Dialog open={Boolean(hub)} onClose={closeHub} maxWidth={false} transitionDuration={{ enter: 150, exit: 0 }} slotProps={{ paper: { sx: dialogPaper } }}>
      {hub && <HubCardInner key={openHubId} hub={hub} onClose={closeHub} />}
    </Dialog>
  );
}
