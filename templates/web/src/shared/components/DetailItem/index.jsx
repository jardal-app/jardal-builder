import { Box, Typography } from '@mui/material';

export default function DetailItem({ label, multiline = false, children }) {
  const empty = children === undefined || children === null || children === '';
  return (
    <Box sx={multiline ? { gridColumn: '1 / -1' } : undefined}>
      <Typography sx={{ fontSize: { xs: 11, sm: 12 }, fontWeight: 600, color: 'text.secondary' }}>{label}</Typography>
      <Typography component="div" sx={{ fontSize: 14, fontWeight: 600, ...(multiline && { whiteSpace: 'pre-wrap' }) }}>
        {empty ? '—' : children}
      </Typography>
    </Box>
  );
}
