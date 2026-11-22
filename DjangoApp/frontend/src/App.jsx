import React, { useState, useEffect } from 'react';
import { ThemeProvider, CssBaseline, Box, AppBar, Toolbar, Typography, Button } from '@mui/material';
import { theme } from './theme/theme';
import { useStore } from './store/useStore';
import CalendarView from './components/CalendarView';
import UnifiedList from './components/UnifiedList';
import TaskForm from './components/TaskForm';
import HubForm from './components/HubForm';
import TaskCard from './components/TaskCard';
import HubCard from './components/HubCard';
import SortPanel from './components/SortPanel';
import SwapVertIcon from '@mui/icons-material/SwapVert';
import { useI18n, useLang } from './i18n';

function App() {
  const { t, lang } = useI18n();
  const setLang = useLang((s) => s.setLang);
  const { fetchHubs, fetchTasks } = useStore();
  const [isTaskFormOpen, setIsTaskFormOpen] = useState(false);
  const [isHubFormOpen, setIsHubFormOpen] = useState(false);
  const [isSortOpen, setIsSortOpen] = useState(false);

  useEffect(() => {
    fetchHubs();
    fetchTasks();
  }, [fetchHubs, fetchTasks]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppBar position="static" elevation={0} sx={{ bgcolor: 'background.paper', color: 'text.primary', borderBottom: '1px solid', borderColor: 'divider' }}>
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1, fontWeight: 700, color: 'primary.main' }}>
            Plider
          </Typography>
          <Box sx={{ display: 'flex', mr: 2, border: '1px solid', borderColor: 'divider', borderRadius: '5px', overflow: 'hidden' }} aria-label={t('language')}>
            {['ru', 'en'].map((l) => (
              <Button
                key={l} color="inherit" size="small" onClick={() => setLang(l)}
                sx={{ minWidth: 40, borderRadius: 0, fontWeight: lang === l ? 700 : 400, bgcolor: lang === l ? 'action.selected' : 'transparent' }}
              >
                {l.toUpperCase()}
              </Button>
            ))}
          </Box>
          <Box sx={{ position: 'relative', mr: 1 }}>
            <Button color="inherit" onClick={() => setIsSortOpen((v) => !v)} startIcon={<SwapVertIcon />} sx={{ bgcolor: isSortOpen ? 'action.selected' : 'transparent' }}>
              {t('sort')}
            </Button>
            {isSortOpen && <SortPanel />}
          </Box>
          <Button color="inherit" onClick={() => setIsHubFormOpen(true)} sx={{ mr: 1 }}>
            {t('addHub')}
          </Button>
          <Button variant="contained" onClick={() => setIsTaskFormOpen(true)}>
            {t('addTask')}
          </Button>
        </Toolbar>
      </AppBar>

        <Box sx={{ display: 'flex', height: 'calc(100vh - 64px)' }}>
          <Box sx={{ width: '60%', borderRight: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
            <CalendarView />
          </Box>

          {/* Ensure this has height 100% and overflowY auto */}
          <Box data-task-list sx={{ width: '40%', height: '100%', overflowY: 'auto', bgcolor: 'background.default' }}>
            <UnifiedList />
          </Box>
       </Box>

      <TaskForm open={isTaskFormOpen} onClose={() => setIsTaskFormOpen(false)} />
      <HubForm open={isHubFormOpen} onClose={() => setIsHubFormOpen(false)} />
      <TaskCard />
      <HubCard />
    </ThemeProvider>
  );
}

export default App;