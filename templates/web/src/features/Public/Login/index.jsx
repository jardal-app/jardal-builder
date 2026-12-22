import { useState } from 'react';
import { Visibility, VisibilityOff } from '@mui/icons-material';
import { Box, Button, IconButton, InputAdornment, Paper, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate, useNavigate } from 'react-router-dom';
import client from '@/api';
import { selectUser } from '@/app/store/store.selectors';
import { login, setLoading, showErrors } from '@/app/store/store.slice';
import logo from '@/assets/logo.png';

export default function Login() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector(selectUser);
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);

  const change = event => setCredentials(current => ({ ...current, [event.target.name]: event.target.value }));

  const submit = async event => {
    event.preventDefault();
    dispatch(setLoading(true));
    try {
      const { data } = await client.post('/user/login', credentials);
      dispatch(login(data.user));
      navigate('/dashboard', { replace: true });
    } catch (error) {
      dispatch(showErrors([error.response?.data?.message ?? t('Auth.Failed')]));
    } finally {
      dispatch(setLoading(false));
    }
  };

  if (user) return <Navigate to="/dashboard" replace />;

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 2, background: 'linear-gradient(135deg, #111d45, #2a3f8f)' }}>
      <Paper component="form" onSubmit={submit} elevation={8} sx={{ width: '100%', maxWidth: 380, p: 4, display: 'grid', gap: 2.5 }}>
        <Box sx={{ textAlign: 'center' }}>
          <Box component="img" src={logo} alt="" sx={{ width: 64, height: 64, mb: 1 }} />
          <Typography variant="h5" sx={{ fontWeight: 700 }}>__APP_TITLE__</Typography>
          <Typography variant="body2" color="text.secondary">{t('Auth.Subtitle')}</Typography>
        </Box>
        <TextField name="username" label={t('Auth.Username')} value={credentials.username} onChange={change} autoComplete="username" required autoFocus />
        <TextField
          name="password"
          type={showPassword ? 'text' : 'password'}
          label={t('Auth.Password')}
          value={credentials.password}
          onChange={change}
          autoComplete="current-password"
          required
          slotProps={{
            input: {
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={() => setShowPassword(value => !value)} aria-label={t(showPassword ? 'Auth.HidePassword' : 'Auth.ShowPassword')} edge="end">
                    {showPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              )
            }
          }}
        />
        <Button type="submit" variant="contained" size="large">{t('Auth.Submit')}</Button>
      </Paper>
    </Box>
  );
}
