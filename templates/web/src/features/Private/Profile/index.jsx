import { useEffect, useState } from 'react';
import { Box, Button, Paper, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useDispatch } from 'react-redux';
import client from '@/api';
import { setLoading, showErrors, showSuccess, updateProfile } from '@/app/store/store.slice';
import TextField from '@/shared/components/TextField';

const FIELDS = [['name', 'text'], ['email', 'email'], ['phone', 'tel']];

export default function Profile() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const [record, setRecord] = useState({ name: '', email: '', phone: '', password: '' });

  useEffect(() => {
    client.get('/user/me')
      .then(({ data }) => setRecord(current => ({ ...current, ...Object.fromEntries(FIELDS.map(([key]) => [key, data?.[key] ?? ''])) })))
      .catch(() => dispatch(showErrors([t('Common.Errors.ReadFailed')])));
  }, [dispatch, t]);

  const setValue = (field, value) => setRecord(current => ({ ...current, [field]: value }));

  const submit = async event => {
    event.preventDefault();
    dispatch(setLoading(true));
    try {
      const { data } = await client.put('/user/update/update_profile', { data: record });
      dispatch(updateProfile({ name: data.name, email: data.email, phone: data.phone }));
      setValue('password', '');
      dispatch(showSuccess({ message: t('Profile.Saved') }));
    } catch (error) {
      dispatch(showErrors([error.response?.data?.message ?? t('Common.Errors.UpdateFailed', { entity: t('Profile.Title') })]));
    } finally {
      dispatch(setLoading(false));
    }
  };

  return (
    <Box sx={{ py: 3, maxWidth: 480 }}>
      <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>{t('Profile.Title')}</Typography>
      <Paper variant="outlined" component="form" onSubmit={submit} sx={{ p: 3, display: 'grid', gap: 2 }}>
        {FIELDS.map(([field, type]) => (
          <TextField
            key={field}
            name={field}
            type={type}
            label={t(`Modules.user.fields.${field}`)}
            value={record[field]}
            required={field === 'name'}
            onChange={event => setValue(field, event.target.value)}
          />
        ))}
        <TextField
          name="password"
          type="password"
          label={t('Profile.NewPassword')}
          autoComplete="new-password"
          minLength={8}
          value={record.password}
          onChange={event => setValue('password', event.target.value)}
        />
        <Button type="submit" variant="contained">{t('Common.Accept')}</Button>
      </Paper>
    </Box>
  );
}
