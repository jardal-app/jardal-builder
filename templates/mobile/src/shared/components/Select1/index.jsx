import { IonItem, IonSelect, IonSelectOption } from '@ionic/react';

export default function Select({ label, options = [], field = 'name', value, setValue }) {
  return (
    <IonItem>
      <IonSelect label={label} labelPlacement="floating" value={value} cancelText="__T_cancel__" onIonChange={e => setValue(e.detail.value)}>
        {options.map(option => {
          const isObject = typeof option === 'object';
          const key = isObject ? option._id : option;
          return (
            <IonSelectOption key={key} value={key}>
              {isObject ? option[field] : option}
            </IonSelectOption>
          );
        })}
      </IonSelect>
    </IonItem>
  );
}
