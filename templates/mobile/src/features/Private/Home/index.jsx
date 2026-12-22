import { IonImg, IonText } from '@ionic/react';
import { useSelector } from 'react-redux';
import { selectUser } from '@/app/store/store.selectors';
import Page from '@/shared/components/Page';

export default function Home() {
  const user = useSelector(selectUser);
  return (
    <Page title="__APP_TITLE__">
      <div className="ion-padding ion-text-center">
        <IonImg src="/logo.png" className="mx-auto w-32 my-6" />
        <IonText>
          <h2>{user?.name}</h2>
        </IonText>
      </div>
    </Page>
  );
}
