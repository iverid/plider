import React, { useState, useEffect } from 'react';
import { ThemeProvider, CssBaseline, Box, AppBar, Toolbar, Typography, Button } from '@mui/material';
import { theme } from './theme/theme';
import { useStore } from './store/useStore';
import CalendarView from './components/CalendarView';
import UnifiedList from './components/UnifiedList';
import TaskForm from './components/TaskForm';
import HubForm from './components/HubForm';

function App() {
  const { fetchHubs, fetchTasks } = useStore();
  const [isTaskFormOpen, setIsTaskFormOpen] = useState(false);
  const [isHubFormOpen, setIsHubFormOpen] = useState(false);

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
          <Button color="inherit" onClick={() => setIsHubFormOpen(true)} sx={{ mr: 1 }}>
            + Hub
          </Button>
          <Button variant="contained" onClick={() => setIsTaskFormOpen(true)}>
            + Task
          </Button>
        </Toolbar>
      </AppBar>

        <Box sx={{ display: 'flex', height: 'calc(100vh - 64px)' }}>
          <Box sx={{ width: '60%', borderRight: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
            <CalendarView />
          </Box>

          {/* Ensure this has height 100% and overflowY auto */}
          <Box sx={{ width: '40%', height: '100%', overflowY: 'auto', bgcolor: 'background.default' }}>
            <UnifiedList />
          </Box>
       </Box>

      <TaskForm open={isTaskFormOpen} onClose={() => setIsTaskFormOpen(false)} />
      <HubForm open={isHubFormOpen} onClose={() => setIsHubFormOpen(false)} />
    </ThemeProvider>
  );
}

export default App;