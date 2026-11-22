import React, { useEffect, useRef, useState } from 'react';
import { Dialog, Box, Button } from '@mui/material';
import { useStore } from '../store/useStore';
import { useI18n } from '../i18n';
import { HUB_PALETTE, randomFrom } from '../theme/palettes';
import { partsToDate } from '../utils/datetime';
import { ACCENT } from '../theme/theme';
import { ColorDot, DeadlineField, SquareCheck, dialogPaper, dialogTitleSx, textInputSx } from './ui';

// "Создать хаб": color circle + name + "show progress" checkbox + optional deadline.
export default function HubForm({ open, onClose }) {
  const { t } = useI18n();
  const addHub = useStore((s) => s.addHub);
  const [name, setName] = useState('');
  const [color, setColor] = useState(HUB_PALETTE[0]);
  const [isSlider, setIsSlider] = useState(true);
  const [dl, setDl] = useState({ date: '', time: '' });
  const busy = useRef(false); // locked after the first click until the form is opened again

  useEffect(() => {
    if (open) {
      busy.current = false;
      setName('');
      setDl({ date: '', time: '' });
      setIsSlider(true);
      setColor(randomFrom(HUB_PALETTE));
    }
  }, [open]);

  const submit = async () => {
    if (busy.current) return;
    busy.current = true;
    try {
    await addHub({
      name: name.trim() || t('defaultHub'),
      color, // the color chosen in the circle is what gets stored
      is_slider: isSlider, // whether the hub shows a progress bar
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
      <Box sx={dialogTitleSx}>{t('createHub')}</Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
        <ColorDot color={color} onChange={setColor} palette={HUB_PALETTE} />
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

      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', rowGap: 1.5, columnGap: 1, mb: 2 }}>
        <SquareCheck checked={isSlider} onChange={setIsSlider} label={t('showProgress')} />

        <DeadlineField date={dl.date} time={dl.time} onChange={setDl} />
      </Box>

      <Box sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 1 }}>
        <Button onClick={onClose} sx={{ color: ACCENT, fontSize: '1.05rem' }}>{t('cancel')}</Button>
        <Button variant="contained" onClick={submit} sx={{ fontSize: '1.05rem', px: 2.5, borderRadius: '5px' }}>
          {t('create')}
        </Button>
      </Box>
    </Dialog>
  );
}
