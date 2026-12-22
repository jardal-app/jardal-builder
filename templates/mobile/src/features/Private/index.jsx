import { IonRouterOutlet, IonSplitPane } from '@ionic/react';
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Redirect, Route } from 'react-router-dom';
import client from '@/api';
import { selectUser } from '@/app/store/store.selectors';
import { logout } from '@/app/store/store.slice';
import Menu from '@/shared/components/Menu';
import Home from './Home';
import { moduleRoutes } from './modules.generated';

const REFRESH_MINUTES = Number(import.meta.env.VITE_SESSION_REFRESH_MINUTES) || 15;

export default function Private() {
  const dispatch = useDispatch();
  const user = useSelector(selectUser);
  const signedIn = Boolean(user);

  useEffect(() => {
    if (!signedIn) return undefined;
    const refresh = () =>
      client.post('/user/refreshToken').catch(error => {
        if (error.response?.status === 401) dispatch(logout());
      });
    refresh();
    const interval = setInterval(refresh, REFRESH_MINUTES * 60 * 1000);
    return () => clearInterval(interval);
  }, [signedIn, dispatch]);

  if (!user) return <Redirect to="/login" />;

  return (
    <IonSplitPane contentId="main">
      <Menu />
      <IonRouterOutlet id="main">
        <Route path="/app/home" exact component={Home} />
        {moduleRoutes}
      </IonRouterOutlet>
    </IonSplitPane>
  );
}
