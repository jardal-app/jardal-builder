import { IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonMenuButton, IonPage, IonTitle, IonToolbar } from '@ionic/react';
import { add } from 'ionicons/icons';
import PermissionCheck from '../PermissionCheck';

export default function Page({ title, backURL, createURL, permissions = [], children }) {
  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">{backURL ? <IonBackButton defaultHref={backURL} /> : <IonMenuButton />}</IonButtons>
          <IonTitle>{title}</IonTitle>
          {createURL && (
            <IonButtons slot="end">
              <IonButton routerLink={createURL} color="success">
                <IonIcon slot="icon-only" icon={add} />
              </IonButton>
            </IonButtons>
          )}
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <PermissionCheck permissions={permissions}>{children}</PermissionCheck>
      </IonContent>
    </IonPage>
  );
}
