import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, Box, Typography, Button } from '@mui/material';
import { useStore } from '../store/useStore';

// Groovebox Hub Palette (Slightly more distinct, matching your screenshot)
const HUB_PALETTE = [
  '#ee6c4d', '#f4a261', '#e9c46a', '#d4e157', '#81c784',
  '#80cbc4', '#64b5f6', '#7986cb', '#ba68c8', '#e57373'
];

const HubForm = ({ open, onClose }) => {
  const { addHub } = useStore();
  const [name, setName] = useState('');
  const [color, setColor] = useState(HUB_PALETTE[0]);

  useEffect(() => {
    if (open) {
      setName('');
      setColor(HUB_PALETTE[0]);
    }
  }, [open]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    addHub({ name, color });
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 3, p: 2 } }}>
      <DialogContent sx={{ p: 0 }}>
        <Typography variant="h5" sx={{ fontWeight: 700, mb: 3, color: '#212121' }}>
          Create Hub
        </Typography>

        <form onSubmit={handleSubmit}>
          {/* Name Input */}
          <input
            type="text"
            placeholder="Hub Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
            style={{
              border: 'none', borderBottom: '2px solid #e0e0e0', background: 'transparent',
              fontSize: '1.2rem', fontWeight: 500, outline: 'none', width: '100%',
              padding: '8px 0', marginBottom: '24px', color: '#212121',
              fontFamily: '"Roboto Mono", monospace'
            }}
          />

          {/* Color Grid */}
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 1.5, mb: 4 }}>
            {HUB_PALETTE.map((c) => (
              <Box
                key={c}
                onClick={() => setColor(c)}
                sx={{
                  width: '100%', aspectRatio: '1', borderRadius: 2, bgcolor: c,
                  cursor: 'pointer', transition: 'all 0.2s',
                  border: color === c ? '3px solid #212121' : '3px solid transparent',
                  '&:hover': { transform: 'scale(1.05)' }
                }}
              />
            ))}
          </Box>

          {/* Buttons */}
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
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
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default HubForm;