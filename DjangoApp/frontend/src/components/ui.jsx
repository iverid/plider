import React, { useRef, useState } from 'react';
import { Box, IconButton, Popover, SvgIcon } from '@mui/material';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import { MONO, ACCENT } from '../theme/theme';
import { useI18n } from '../i18n';
import { toDateStr } from '../utils/datetime';

export const CHIP_BG = '#f5f5f5';
export const MUTED = '#9e9e9e';

export const dialogPaper = {
  borderRadius: '5px',
  p: 2.5,
  width: 480,
  maxWidth: 'calc(100% - 32px)',
  m: 2,
  bgcolor: '#fff',
  boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
};

// Calendar with a small flame: "deadline".
export function DeadlineIcon(props) {
  return (
    <SvgIcon {...props} viewBox="0 0 24 24">
      <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.5 12V8.5a3 3 0 0 0-3-3h-11a3 3 0 0 0-3 3v9a3 3 0 0 0 3 3H11" />
        <path d="M3.5 10h17M8 3.5v3M16 3.5v3" />
        <path
          d="M18 21.5c-1.9 0-3.2-1.3-3.2-3 0-1.4 1.1-2.2 1.6-3.3.8.5 1.3 1.2 1.4 2 .4-.3.6-.7.6-1.2 1.1.8 1.5 1.7 1.5 2.5 0 1.7-1.3 3-1.9 3z"
          fill="#fff"
        />
      </g>
    </SvgIcon>
  );
}

// Round color button that opens a palette grid.
export function ColorDot({ color, onChange, palette, size = 30 }) {
  const { t } = useI18n();
  const [anchor, setAnchor] = useState(null);
  return (
    <>
      <Box
        component="button"
        type="button"
        onClick={(e) => setAnchor(e.currentTarget)}
        aria-label={t('color')}
        sx={{
          width: size, height: size, borderRadius: '50%', bgcolor: color, border: 0, p: 0,
          cursor: 'pointer', flexShrink: 0, transition: 'transform .15s',
          '&:hover': { transform: 'scale(1.08)' },
        }}
      />
      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: { sx: { p: 1.5, borderRadius: '5px', mt: 0.5 } } }}
      >
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(5, 28px)', gap: 1 }}>
          {palette.map((c) => (
            <Box
              key={c}
              component="button"
              type="button"
              onClick={() => { onChange(c); setAnchor(null); }}
              sx={{
                width: 28, height: 28, borderRadius: '50%', bgcolor: c, p: 0, cursor: 'pointer',
                border: c === color ? `2px solid ${ACCENT}` : '2px solid transparent',
                '&:hover': { transform: 'scale(1.1)' },
              }}
            />
          ))}
        </Box>
      </Popover>
    </>
  );
}

const chipSx = (filled) => ({
  position: 'relative', display: 'inline-flex', alignItems: 'center', bgcolor: CHIP_BG,
  borderRadius: '5px', px: 1.5, py: 0.75, fontFamily: MONO, fontSize: '1rem',
  color: filled ? '#616161' : '#bdbdbd', whiteSpace: 'nowrap', cursor: 'pointer',
  '&:hover': { bgcolor: '#eeeeee' },
});

// Chip that looks like text but is backed by a native date/time input.
export function PickerChip({ type, value, onChange, display, placeholder, sx, inputRef }) {
  const own = useRef(null);
  const ref = inputRef || own;
  return (
    <Box sx={{ ...chipSx(Boolean(value)), ...sx }}>
      {value ? display : placeholder}
      <input
        ref={ref}
        type={type}
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        onClick={() => { try { ref.current.showPicker(); } catch { /* not supported */ } }}
        style={{
          position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0,
          cursor: 'pointer', border: 0, padding: 0,
        }}
      />
    </Box>
  );
}

// Chip backed by a native <select>. options: [{ value, label }]
export function SelectChip({ value, onChange, options, placeholder, sx }) {
  const current = options.find((o) => String(o.value) === String(value));
  return (
    <Box sx={{ ...chipSx(Boolean(current && current.value !== '')), pr: 1, ...sx }}>
      <Box component="span" sx={{ flexGrow: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {current && current.value !== '' ? current.label : placeholder}
      </Box>
      <KeyboardArrowDownIcon sx={{ fontSize: 18, ml: 0.5, color: MUTED }} />
      <select
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        style={{
          position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer',
        }}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </Box>
  );
}

export const textInputSx = {
  flexGrow: 1, minWidth: 0, bgcolor: CHIP_BG, borderRadius: '5px', border: 0, outline: 'none',
  px: 2, py: 1.25, fontFamily: MONO, fontSize: '1.05rem', color: '#424242',
  '&::placeholder': { color: '#c4c4c4' },
  '&:focus': { bgcolor: '#efefef' },
};

export const dialogTitleSx = { fontFamily: MONO, fontSize: '1.4rem', fontWeight: 500, color: '#000', mb: 2 };

// Deadline field of the creation forms: date chip + time chip + ONE flame icon that opens the
// date picker. Built from chips (no native datetime input), so it always fits and never shows
// the browser's own calendar icon.
export function DeadlineField({ date, time, onChange }) {
  const { t, fmtDate, fmtTime } = useI18n();
  const dateRef = useRef(null);
  const chip = { fontSize: '0.95rem', px: 1.25 };
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
      <PickerChip
        type="date" inputRef={dateRef} value={date} sx={chip}
        onChange={(d) => onChange(d ? { date: d, time: time || '09:00' } : { date: '', time: '' })}
        display={date && fmtDate(date)} placeholder={t('deadline')}
      />
      <PickerChip
        type="time" value={date ? time : ''} sx={chip}
        onChange={(v) => onChange({ date: date || toDateStr(new Date()), time: v || '09:00' })}
        display={time && fmtTime(time)} placeholder={t('time')}
      />
      <IconButton size="small" onClick={() => { try { dateRef.current.showPicker(); } catch { /* not supported */ } }} sx={{ color: MUTED }}>
        <DeadlineIcon />
      </IconButton>
    </Box>
  );
}

// Square checkbox with a label, as in the hub creation form.
export function SquareCheck({ checked, onChange, label }) {
  return (
    <Box onClick={() => onChange(!checked)} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, cursor: 'pointer', userSelect: 'none' }}>
      <Box
        role="checkbox" aria-checked={checked}
        sx={{ width: 30, height: 30, borderRadius: '5px', display: 'flex', alignItems: 'center', justifyContent: 'center',
          bgcolor: checked ? ACCENT : '#f0f0f0', color: '#fff', transition: 'background-color .15s', flexShrink: 0 }}
      >
        {checked && <CheckRoundedIcon fontSize="small" />}
      </Box>
      <Box sx={{ fontFamily: MONO, fontSize: '1.05rem', color: '#9e9e9e' }}>{label}</Box>
    </Box>
  );
}
