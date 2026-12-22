import {
  /*@slot:reactImports*/
  useState
} from 'react';
import { IonButton, IonList, useIonAlert, useIonViewWillEnter } from '@ionic/react';
import { useDispatch } from 'react-redux';
import { useHistory, useParams } from 'react-router-dom';
import { setLoading, showSuccess } from '@/app/store/store.slice';
import {
  create__Module__,
  update__Module__,
  get__Module__ById,
  /*@slot:apiImports*/
} from '@/features/Private/__section__/__module__/api';
import Input from '@/shared/components/Input';
import Page from '@/shared/components/Page';
/*@slot:imports*/

const initialRecord = () => ({
  /*@slot:fieldsModel*/
});

export default function __Module___form() {
  const { id } = useParams();
  const history = useHistory();
  const dispatch = useDispatch();
  const [alert] = useIonAlert();
  const [record, set_record] = useState(initialRecord);
  /*@slot:extraStates*/

  /*@slot:foreigns*/
  const setValue = (field, value) => set_record(current => ({ ...current, [field]: value }));
  const showError = message => alert({ header: '__T_error__', message, buttons: ['__T_accept__'] });

  useIonViewWillEnter(() => {
    set_record(initialRecord());
    Promise.all([
      /*@slot:callForeigns*/
    ]);
    if (!id) return;
    dispatch(setLoading(true));
    get__Module__ById(id)
      .then(data => {
        const update = initialRecord();
        for (const key of Object.keys(update)) {
          if (data[key] !== undefined && data[key] !== null) update[key] = data[key];
        }
        /*@slot:convertRead*/
        set_record(update);
      })
      .catch(() => showError('__T_loadFailed__'))
      .finally(() => dispatch(setLoading(false)));
  }, [id]);

  async function handleSubmit(event) {
    event.preventDefault();
    const errors = [];
    /*@slot:validations*/
    if (errors.length) {
      showError(errors.join(' '));
      return;
    }
    dispatch(setLoading(true));
    try {
      /*@slot:beforeSend*/
      const payload = { ...record };
      /*@slot:payload*/
      if (id) await update__Module__(id, { data: payload });
      else await create__Module__(payload);
      dispatch(showSuccess({ message: id ? '__T_updated__' : '__T_created__' }));
      history.replace('/app/__module__/list');
    } catch (error) {
      showError(error?.response?.data?.message ?? '__T_saveFailed__');
    } finally {
      dispatch(setLoading(false));
    }
  }

  return (
    <Page
      title={id ? '__T_edit__ __ModuleLabel__' : '__T_new__ __ModuleLabel__'}
      backURL="/app/__module__/list"
      permissions={[id ? 'update___module__' : 'create___module__']}
    >
      <form onSubmit={handleSubmit}>
        <IonList>
          {/*@slot:inputs*/}
        </IonList>
        <IonButton type="submit" expand="block" className="ion-margin">__T_save__</IonButton>
      </form>
    </Page>
  );
}
