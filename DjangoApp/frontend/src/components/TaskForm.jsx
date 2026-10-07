import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, Box, Typography, Button, IconButton } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import { useStore } from '../store/useStore';

// Groovebox Task Palette (Soft, pastel, aesthetic)
const TASK_PALETTE = [
  '#ffadad', '#ffd6a5', '#fdffb6', '#caffbf', '#9bf6ff',
  '#a0c4ff', '#bdb2ff', '#ffc6ff', '#d0f4de', '#a9def9',
  '#e4c1f9', '#fcf6bd'
];

const TaskForm = ({ open, onClose, defaultHubId = '' }) => {
  const { hubs, addTask } = useStore();
  const [name, setName] = useState('');
  const [deadline, setDeadline] = useState('');
  const [color, setColor] = useState(TASK_PALETTE[0]);
  const [hub, setHub] = useState(defaultHubId);

  useEffect(() => {
    if (open) {
      setName('');
      setDeadline('');
      setHub(defaultHubId);
      // Assign a random pastel color from the palette
      setColor(TASK_PALETTE[Math.floor(Math.random() * TASK_PALETTE.length)]);
    }
  }, [open, defaultHubId]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    addTask({
      name,
      type: 'NOR',
      hub: hub || null,
      deadline: deadline ? new Date(deadline).toISOString() : null,
      // Note: If your backend doesn't store task color yet, you can ignore this.
      // If it does, pass it here. For now, we use the stable hash in the list.
    });
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3, p: 2 } }}>
      <DialogContent sx={{ p: 0 }}>
        <Typography variant="h5" sx={{ fontWeight: 700, mb: 3, color: '#212121' }}>
          Create Task
        </Typography>

        <form onSubmit={handleSubmit}>
          {/* Top Row: Color Circle + Name Input */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 4, bgcolor: '#f8f9fa', p: 1.5, borderRadius: 2 }}>
            <Box
              sx={{
                width: 48, height: 48, borderRadius: '50%', bgcolor: color,
                cursor: 'pointer', transition: 'transform 0.2s',
                '&:hover': { transform: 'scale(1.1)' }
              }}
              onClick={() => setColor(TASK_PALETTE[Math.floor(Math.random() * TASK_PALETTE.length)])}
            />
            <input
              type="text"
              placeholder="Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              style={{
                border: 'none', background: 'transparent', fontSize: '1.5rem',
                fontWeight: 500, outline: 'none', width: '100%', color: '#212121',
                fontFamily: '"Roboto Mono", monospace'
              }}
            />
          </Box>

          {/* Optional: Hub Selector (Small dropdown) */}
          {hubs.length > 0 && (
            <Box sx={{ mb: 3 }}>
              <select
                value={hub}
                onChange={(e) => setHub(e.target.value)}
                style={{ border: '1px solid #e0e0e0', borderRadius: 8, padding: '8px 12px', width: '100%', fontSize: '0.9rem', outline: 'none' }}
              >
                <option value="">No Hub (Standalone)</option>
                {hubs.map(h => <option key={h.hub_id} value={h.hub_id}>{h.name}</option>)}
              </select>
            </Box>
          )}

          {/* Bottom Row: Date Picker + Buttons */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 4 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, bgcolor: '#f8f9fa', p: 1, borderRadius: 2 }}>
              <input
                type="datetime-local"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                style={{ border: 'none', background: 'transparent', fontSize: '1rem', outline: 'none', color: '#757575' }}
              />
              <CalendarMonthIcon sx={{ color: '#757575' }} />
            </Box>

            <Box sx={{ display: 'flex', gap: 2 }}>
              <Button onClick={onClose} sx={{ color: '#757575', fontSize: '1rem', fontWeight: 600, textTransform: 'none' }}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="contained"
                sx={{
                  bgcolor: '#6366f1', color: 'white', fontSize: '1rem', fontWeight: 600,
                  borderRadius: 2, px: 4, textTransform: 'none',
                  '&:hover': { bgcolor: '#4f46e5' }
                }}
              >
                Create
              </Button>
            </Box>
          </Box>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default TaskForm;