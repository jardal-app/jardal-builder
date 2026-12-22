import { IonCheckbox, IonItem, IonLabel, IonList } from '@ionic/react';

export default function MultiCheckbox({ label, options = [], field = 'name', value = [], setValue }) {
  const toggle = (key, checked) => setValue(checked ? [...value, key] : value.filter(item => item !== key));

  return (
    <IonList>
      {label && (
        <IonItem lines="none">
          <IonLabel className="font-semibold">{label}</IonLabel>
        </IonItem>
      )}
      {options.map(option => {
        const isObject = typeof option === 'object';
        const key = isObject ? option._id : option;
        return (
          <IonItem key={key}>
            <IonCheckbox justify="space-between" checked={value.includes(key)} onIonChange={e => toggle(key, e.detail.checked)}>
              {isObject ? option[field] : option}
            </IonCheckbox>
          </IonItem>
        );
      })}
    </IonList>
  );
}
