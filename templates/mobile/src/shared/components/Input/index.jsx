import { IonInput, IonItem, IonTextarea } from '@ionic/react';

/** With `name`, `setValue` is a state setter for an object and only that key is updated. */
export default function Input({
  type = 'text', name, value, setValue, labelPlacement = 'floating', minLength, maxLength, readOnly = false, ...props
}) {
  const change = event => {
    const next = event.target.value ?? '';
    if (name) setValue(current => ({ ...current, [name]: next }));
    else setValue(next);
  };
  const shared = { ...props, value, labelPlacement, minlength: minLength, maxlength: maxLength, readonly: readOnly, onIonInput: change };

  return (
    <IonItem>
      {type === 'textarea' ? <IonTextarea autoGrow {...shared} /> : <IonInput type={type} {...shared} />}
    </IonItem>
  );
}
