import { useState } from 'react';
import { IonButton, IonContent, IonImg, IonInput, IonPage, IonText } from '@ionic/react';
import { useDispatch, useSelector } from 'react-redux';
import { Redirect, useHistory } from 'react-router-dom';
import client from '@/api';
import { selectUser } from '@/app/store/store.selectors';
import { login, setLoading, showErrors } from '@/app/store/store.slice';
import logo from '@/assets/logo.png';

export default function Login() {
  const dispatch = useDispatch();
  const history = useHistory();
  const user = useSelector(selectUser);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  if (user) return <Redirect to="/app/home" />;

  const submit = async event => {
    event.preventDefault();
    dispatch(setLoading(true));
    try {
      const { data } = await client.post('/user/login', { username, password });
      dispatch(login(data.user));
      history.replace('/app/home');
    } catch (error) {
      dispatch(showErrors([error.response?.data?.message ?? '__T_authError__']));
    } finally {
      dispatch(setLoading(false));
    }
  };

  return (
    <IonPage>
      <IonContent className="ion-padding">
        <form onSubmit={submit} className="mx-auto max-w-sm flex flex-col gap-4 pt-10">
          <IonImg src={logo} className="mx-auto w-24" />
          <IonText className="ion-text-center">
            <h2>__APP_TITLE__</h2>
          </IonText>
          <IonInput label="__T_username__" labelPlacement="floating" fill="outline" autocomplete="username" required value={username} onIonInput={e => setUsername(e.target.value)} />
          <IonInput label="__T_password__" labelPlacement="floating" fill="outline" type="password" autocomplete="current-password" required value={password} onIonInput={e => setPassword(e.target.value)} />
          <IonButton type="submit" expand="block">__T_signIn__</IonButton>
        </form>
      </IonContent>
    </IonPage>
  );
}
