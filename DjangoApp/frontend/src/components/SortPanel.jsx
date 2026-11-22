import React from 'react';
import { Box, Paper } from '@mui/material';
import { useStore } from '../store/useStore';
import { useI18n } from '../i18n';
import { MONO, ACCENT } from '../theme/theme';

function Option({ checked, label, onClick }) {
  return (
    <Box onClick={onClick} role="radio" aria-checked={checked} sx={{ display: 'flex', alignItems: 'center', gap: 1.75, py: 0.9, cursor: 'pointer', userSelect: 'none' }}>
      <Box sx={{ width: 22, height: 22, borderRadius: '50%', flexShrink: 0, bgcolor: checked ? ACCENT : '#f0f0f0', transition: 'background-color .15s' }} />
      <Box sx={{ fontFamily: MONO, fontSize: '1rem', color: '#616161', whiteSpace: 'nowrap' }}>{label}</Box>
    </Box>
  );
}

const Divider = () => <Box sx={{ borderTop: '1px solid #cfcfcf', my: 0.75 }} />;

// Dropdown under the sort button; it stays open until the button is clicked again.
export default function SortPanel() {
  const { t } = useI18n();
  const view = useStore((s) => s.view);
  const setView = useStore((s) => s.setView);
  return (
    <Paper elevation={4} sx={{ position: 'absolute', top: 'calc(100% + 8px)', right: 0, zIndex: 1250, px: 2.5, py: 1.5, borderRadius: '5px', minWidth: 300 }}>
      {[['custom', 'sortCustom'], ['urgency', 'sortUrgency'], ['hubsFirst', 'sortHubsFirst'], ['tasksFirst', 'sortTasksFirst']].map(([v, k]) => (
        <Option key={v} checked={view.sort === v} label={t(k)} onClick={() => setView({ sort: v })} />
      ))}
      <Divider />
      <Option checked={view.recurring} label={t('recInclude')} onClick={() => setView({ recurring: true })} />
      <Option checked={!view.recurring} label={t('recExclude')} onClick={() => setView({ recurring: false })} />
      <Divider />
      <Option checked={view.hubs} label={t('hubsInclude')} onClick={() => setView({ hubs: true })} />
      <Option checked={!view.hubs} label={t('hubsExclude')} onClick={() => setView({ hubs: false })} />
    </Paper>
  );
}
