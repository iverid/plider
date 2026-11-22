import { createTheme } from '@mui/material/styles';

export const MONO = '"JetBrains Mono", "Roboto Mono", "SF Mono", Menlo, Consolas, monospace';
export const ACCENT = '#1fb3ac'; // teal
export const SLIDER_GREEN = '#6f9a73'; // muted green for progress bars

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: ACCENT },
    secondary: { main: '#ca798f' },
    background: { default: '#f4f4f4', paper: '#ffffff' },
    text: { primary: '#212121', secondary: '#757575' },
  },
  typography: {
    fontFamily: MONO,
    h5: { fontWeight: 600 },
    h6: { fontWeight: 600 },
  },
  shape: { borderRadius: 5 },
  components: {
    MuiButton: {
      styleOverrides: {
        root: { textTransform: 'none', fontWeight: 500, boxShadow: 'none', fontFamily: MONO },
      },
    },
  },
});
