import { createTheme } from '@mui/material/styles';

// Change the brand colors here and in index.css.
export const createAppTheme = () =>
  createTheme({
    palette: {
      primary: { main: '#111d45', contrastText: '#fff' },
      secondary: { main: '#c50808', contrastText: '#fff' },
      success: { main: '#28c76f', contrastText: '#fff' },
      warning: { main: '#ffc107', contrastText: '#111' },
      error: { main: '#d02c23', contrastText: '#fff' },
      info: { main: '#d7d1f0', contrastText: '#111d45' },
      background: { default: '#f8fafc', paper: '#fff' },
      text: { primary: '#111d45', secondary: '#535862' },
      divider: '#e9eaeb'
    },
    typography: {
      fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
      button: { textTransform: 'none', fontWeight: 600 }
    },
    shape: { borderRadius: 8 }
  });
