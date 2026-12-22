import { IonText } from '@ionic/react';
import { useSelector } from 'react-redux';
import { selectUser } from '@/app/store/store.selectors';
import { hasPermissions } from '@/app/store/store.slice';

export default function PermissionCheck({ permissions, children }) {
  const user = useSelector(selectUser);
  if (hasPermissions(user, permissions)) return children;
  return (
    <div className="ion-padding">
      <IonText color="danger">__T_forbidden__</IonText>
    </div>
  );
}
