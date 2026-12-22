import { useState } from 'react';
import {
  IonFab, IonFabButton, IonIcon, IonInfiniteScroll, IonInfiniteScrollContent, IonItem, IonLabel, IonList, IonModal,
  IonSearchbar, useIonViewWillEnter
} from '@ionic/react';
import { print } from 'ionicons/icons';
import { useDispatch, useSelector } from 'react-redux';
import { selectUser } from '@/app/store/store.selectors';
import { hasPermissions, showErrors } from '@/app/store/store.slice';
import { list__Module__ } from '@/features/Private/__section__/__module__/api';
import Page from '@/shared/components/Page';
import __Module___report from './__Module___report';
/*@slot:imports*/

const PAGE_SIZE = 50;
const populate = [
  /*@slot:populate*/
  'last_user'
];

export default function __Module___list() {
  const dispatch = useDispatch();
  const user = useSelector(selectUser);
  const [list, setList] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [term, setTerm] = useState('');
  const [reportOpen, setReportOpen] = useState(false);

  const load = async (nextPage, search) => {
    try {
      const result = await list__Module__({
        page: nextPage,
        limit: PAGE_SIZE,
        search: search ? { all: search } : {},
        populate,
        count: true
      });
      setList(current => (nextPage === 1 ? result.list : [...current, ...result.list]));
      setPage(nextPage);
      setTotal(result.count ?? 0);
    } catch {
      dispatch(showErrors(['__T_loadFailed__']));
    }
  };

  useIonViewWillEnter(() => {
    load(1, term);
  }, [term]);

  const search = value => {
    setTerm(value);
    load(1, value);
  };

  return (
    <Page
      title="__ModuleLabel__"
      createURL={hasPermissions(user, ['create___module__']) ? '/app/__module__/create' : null}
      permissions={['read___module__']}
    >
      <IonSearchbar debounce={600} placeholder="__T_searchPlaceholder__" onIonInput={e => search((e.target.value ?? '').trim())} />
      <IonList>
        {list.map(record => (
          <IonItem key={record._id} routerLink={`/app/__module__/detail/${record._id}`}>
            <IonLabel className="ion-text-wrap">
              <h2 className="font-semibold">
                {/*@slot:title*/}
              </h2>
              {/*@slot:summary*/}
            </IonLabel>
          </IonItem>
        ))}
      </IonList>
      <IonInfiniteScroll disabled={list.length >= total} onIonInfinite={e => load(page + 1, term).finally(() => e.target.complete())}>
        <IonInfiniteScrollContent loadingText="__T_loading__" loadingSpinner="bubbles" />
      </IonInfiniteScroll>
      {hasPermissions(user, ['report___module__']) && (
        <IonFab slot="fixed" vertical="bottom" horizontal="end">
          <IonFabButton onClick={() => setReportOpen(true)}>
            <IonIcon icon={print} />
          </IonFabButton>
        </IonFab>
      )}
      <IonModal isOpen={reportOpen} onDidDismiss={() => setReportOpen(false)}>
        <__Module___report onClose={() => setReportOpen(false)} />
      </IonModal>
    </Page>
  );
}
