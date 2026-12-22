import { Box, Button, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeContent: 'center', gap: 2, textAlign: 'center' }}>
      <Typography variant="h1" sx={{ fontWeight: 800 }}>404</Typography>
      <Typography color="text.secondary">{t('NotFound.Title')}</Typography>
      <Button component={Link} to="/dashboard" variant="contained">{t('NotFound.Back')}</Button>
    </Box>
  );
}
