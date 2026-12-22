import { IonApp, IonLoading, IonRouterOutlet, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { useSelector } from 'react-redux';
import { Redirect, Route } from 'react-router-dom';
import { selectLoading } from './app/store/store.selectors';
import Private from './features/Private';
import Login from './features/Public/Login';

import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import '@ionic/react/css/padding.css';
import '@ionic/react/css/float-elements.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';
import './theme/variables.css';

setupIonicReact();

export default function App() {
  const loading = useSelector(selectLoading);
  return (
    <IonApp>
      <IonLoading isOpen={loading} message="__T_loading__" />
      <IonReactRouter>
        <IonRouterOutlet>
          <Route path="/" exact render={() => <Redirect to="/app/home" />} />
          <Route path="/login" exact component={Login} />
          <Route path="/app" component={Private} />
        </IonRouterOutlet>
      </IonReactRouter>
    </IonApp>
  );
}
