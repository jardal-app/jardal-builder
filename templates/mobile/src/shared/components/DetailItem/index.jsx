import { IonItem, IonLabel } from '@ionic/react';

export default function DetailItem({ label, children }) {
  return (
    <IonItem>
      <IonLabel className="ion-text-wrap">
        <p className="font-semibold">{label}</p>
        <div>{children}</div>
      </IonLabel>
    </IonItem>
  );
}
