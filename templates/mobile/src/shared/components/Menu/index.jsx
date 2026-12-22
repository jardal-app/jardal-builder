import { IonContent, IonIcon, IonItem, IonLabel, IonList, IonListHeader, IonMenu, IonMenuToggle, IonNote } from '@ionic/react';
import { homeOutline, logOutOutline } from 'ionicons/icons';
import { useDispatch, useSelector } from 'react-redux';
import { useHistory, useLocation } from 'react-router-dom';
import { selectUser } from '@/app/store/store.selectors';
import { hasPermissions, logout } from '@/app/store/store.slice';
import { moduleNavigation } from './menu.generated';
import './Menu.css';

export default function Menu() {
  const dispatch = useDispatch();
  const history = useHistory();
  const { pathname } = useLocation();
  const user = useSelector(selectUser);

  const entry = ({ name, href, icon }) => (
    <IonMenuToggle autoHide={false} key={href}>
      <IonItem
        routerLink={href}
        routerDirection="root"
        lines="none"
        detail={false}
        className={pathname.startsWith(href.replace(/list$/, '')) ? 'selected' : ''}
      >
        <IonIcon aria-hidden="true" slot="start" icon={icon} />
        <IonLabel>{name}</IonLabel>
      </IonItem>
    </IonMenuToggle>
  );

  const signOut = () => {
    dispatch(logout());
    history.replace('/login');
  };

  return (
    <IonMenu contentId="main" type="overlay">
      <IonContent>
        <IonList>
          <IonListHeader>__APP_TITLE__</IonListHeader>
          <IonNote className="ion-padding-start">{user?.name}</IonNote>
          {entry({ name: '__T_home__', href: '/app/home', icon: homeOutline })}
        </IonList>
        {moduleNavigation.map(section => {
          const modules = section.children.filter(item => hasPermissions(user, item.permissions));
          if (!modules.length) return null;
          return (
            <IonList key={section.name}>
              <IonListHeader>{section.name}</IonListHeader>
              {modules.map(entry)}
            </IonList>
          );
        })}
        <IonList>
          <IonMenuToggle autoHide={false}>
            <IonItem button detail={false} lines="none" onClick={signOut}>
              <IonIcon aria-hidden="true" slot="start" icon={logOutOutline} />
              <IonLabel>__T_signOut__</IonLabel>
            </IonItem>
          </IonMenuToggle>
        </IonList>
      </IonContent>
    </IonMenu>
  );
}
