// Loading.jsx
import { Backdrop, CircularProgress } from '@mui/material';

export default function Loading() {
  return (
    <Backdrop
      open
      sx={{
        bgcolor: 'rgba(0,0,0,0.6)',
        color: '#fff',
        zIndex: (theme) => theme.zIndex.modal + 1,
      }}
    >
      <CircularProgress color="inherit" size={50} thickness={4} />
    </Backdrop>
  );
}
