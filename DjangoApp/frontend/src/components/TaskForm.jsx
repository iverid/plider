import React, { useEffect, useRef, useState } from 'react';
import { Dialog, Box, Button } from '@mui/material';
import { useStore } from '../store/useStore';
import { useI18n } from '../i18n';
import { TASK_PALETTE, randomFrom } from '../theme/palettes';
import { partsToDate } from '../utils/datetime';
import { ACCENT } from '../theme/theme';
import { ColorDot, DeadlineField, dialogPaper, dialogTitleSx, textInputSx } from './ui';

// "Создать задачу": color circle + name + optional deadline.
export default function TaskForm({ open, onClose, defaultHubId = null }) {
  const { t } = useI18n();
  const addTask = useStore((s) => s.addTask);
  const [name, setName] = useState('');
  const [color, setColor] = useState(TASK_PALETTE[0]);
  const [dl, setDl] = useState({ date: '', time: '' });
  const busy = useRef(false); // locked after the first click until the form is opened again

  // Every time the form opens it starts with a fresh random color.
  useEffect(() => {
    if (open) {
      busy.current = false;
      setName('');
      setDl({ date: '', time: '' });
      setColor(randomFrom(TASK_PALETTE));
    }
  }, [open]);

  const submit = async () => {
    if (busy.current) return;
    busy.current = true;
    try {
    await addTask({
      name: name.trim() || t('defaultTask'),
      color, // the color chosen in the circle is what gets stored
      hub: defaultHubId,
      deadline: dl.date ? partsToDate(dl.date, dl.time || '09:00').toISOString() : null,
    });
    onClose();
    } catch (e) {
      busy.current = false; // failed: allow a retry
      throw e;
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth={false} slotProps={{ paper: { sx: dialogPaper } }}>
      <Box sx={dialogTitleSx}>{t('createTask')}</Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
        <ColorDot color={color} onChange={setColor} palette={TASK_PALETTE} />
        <Box
          component="input"
          autoFocus
          placeholder={t('name')}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          sx={textInputSx}
        />
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', rowGap: 1.5, columnGap: 1 }}>
        <DeadlineField date={dl.date} time={dl.time} onChange={setDl} />
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 'auto' }}>
          <Button onClick={onClose} sx={{ color: ACCENT, fontSize: '1.05rem' }}>{t('cancel')}</Button>
          <Button variant="contained" onClick={submit} sx={{ fontSize: '1.05rem', px: 2.5, borderRadius: '5px' }}>
            {t('create')}
          </Button>
        </Box>
      </Box>
    </Dialog>
  );
}
