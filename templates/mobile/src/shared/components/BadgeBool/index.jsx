import { IonChip } from '@ionic/react';

export default function BadgeBool({ value, si = '__T_yes__', no = '__T_noAnswer__' }) {
  return <IonChip color={value ? 'success' : 'danger'}>{value ? si : no}</IonChip>;
}
