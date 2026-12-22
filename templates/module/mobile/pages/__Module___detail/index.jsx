import { useState } from 'react';
import { IonButton, IonList, useIonAlert, useIonViewWillEnter } from '@ionic/react';
import { useDispatch, useSelector } from 'react-redux';
import { useHistory, useParams } from 'react-router-dom';
import { selectUser } from '@/app/store/store.selectors';
import { hasPermissions, setLoading, showErrors } from '@/app/store/store.slice';
import { get__Module__ById, delete__Module__ } from '@/features/Private/__section__/__module__/api';
import DetailItem from '@/shared/components/DetailItem';
import Page from '@/shared/components/Page';
import { formatDateTime } from '@/shared/utils/format';
/*@slot:imports*/

const populate = [
  /*@slot:populate*/
  'last_user'
];

export default function __Module___detail() {
  const { id } = useParams();
  const history = useHistory();
  const dispatch = useDispatch();
  const user = useSelector(selectUser);
  const [alert] = useIonAlert();
  const [record, set_record] = useState({});

  useIonViewWillEnter(() => {
    dispatch(setLoading(true));
    get__Module__ById(id, { populate })
      .then(data => set_record(data ?? {}))
      .catch(() => dispatch(showErrors(['__T_loadFailed__'])))
      .finally(() => dispatch(setLoading(false)));
  }, [id]);

  const remove = () => {
    dispatch(setLoading(true));
    delete__Module__(id)
      .then(() => history.replace('/app/__module__/list'))
      .catch(() => dispatch(showErrors(['__T_deleteFailed__'])))
      .finally(() => dispatch(setLoading(false)));
  };

  const confirmRemove = () =>
    alert({
      header: '__T_alert__',
      message: '__T_confirmDelete__',
      buttons: [
        { text: '__T_cancel__', role: 'cancel' },
        { text: '__T_confirm__', role: 'destructive', handler: remove }
      ]
    });

  return (
    <Page title="__ModuleLabel__" backURL="/app/__module__/list" permissions={['read___module__']}>
      <IonList>
        {/*@slot:details*/}
        <DetailItem label="__T_lastEditor__">{record?.last_user?.name}</DetailItem>
        <DetailItem label="__T_createdAt__">{formatDateTime(record?.createdAt)}</DetailItem>
        <DetailItem label="__T_updatedAt__">{formatDateTime(record?.updatedAt)}</DetailItem>
      </IonList>
      <div className="ion-padding">
        {hasPermissions(user, ['update___module__']) && (
          <IonButton expand="block" routerLink={`/app/__module__/update/${id}`}>__T_edit__</IonButton>
        )}
        {hasPermissions(user, ['delete___module__']) && (
          <IonButton expand="block" color="danger" fill="outline" onClick={confirmRemove}>__T_delete__</IonButton>
        )}
      </div>
    </Page>
  );
}
