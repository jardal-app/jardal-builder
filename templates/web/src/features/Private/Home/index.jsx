import { Box, Card, CardActionArea, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { moduleNavigation } from '@/app/router/menu.generated';
import { selectUser } from '@/app/store/store.selectors';
import { hasPermissions } from '@/app/store/store.slice';
import Icon from '@/shared/components/Icon';

export default function Home() {
  const { t } = useTranslation();
  const user = useSelector(selectUser);

  return (
    <Box sx={{ py: 3 }}>
      <Typography variant="h5" sx={{ fontWeight: 700 }}>{t('Common.Welcome', { name: user?.name ?? '' })}</Typography>
      {moduleNavigation.map(section => {
        const modules = section.children.filter(item => hasPermissions(user, item.permissions));
        if (!modules.length) return null;
        return (
          <Box key={section.name} sx={{ mt: 3 }}>
            <Typography variant="overline" color="text.secondary">{t(section.name)}</Typography>
            <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))' }}>
              {modules.map(item => (
                <Card key={item.href} variant="outlined">
                  <CardActionArea component={Link} to={item.href} sx={{ display: 'flex', justifyContent: 'flex-start', gap: 1.5, p: 2 }}>
                    <Icon name={item.icon} className="h-6 w-6" />
                    <Typography sx={{ fontWeight: 600 }}>{t(item.name)}</Typography>
                  </CardActionArea>
                </Card>
              ))}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}
