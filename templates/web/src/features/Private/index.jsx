import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate, Outlet } from 'react-router-dom';
import client from '@/api';
import { selectUser } from '@/app/store/store.selectors';
import { logout } from '@/app/store/store.slice';

const REFRESH_MINUTES = Number(import.meta.env.VITE_SESSION_REFRESH_MINUTES) || 15;

function Private() {
  const dispatch = useDispatch();
  const user = useSelector(selectUser);
  const signedIn = Boolean(user);

  useEffect(() => {
    if (!signedIn) return undefined;
    const refresh = () =>
      client.post('/user/refreshToken').catch(error => {
        // Keep the session through network hiccups; drop it only when the API rejects it.
        if (error.response?.status === 401) dispatch(logout());
      });
    refresh();
    const interval = setInterval(refresh, REFRESH_MINUTES * 60 * 1000);
    return () => clearInterval(interval);
  }, [signedIn, dispatch]);

  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}

export default Private;
