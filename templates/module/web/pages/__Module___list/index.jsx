import { useCallback, useEffect, useState } from 'react';
import OptionsRUD from '@/shared/components/OptionsRUD';
import PageHeader from '@/shared/components/Header';
import DataTable from '@/shared/components/DataTable';
import FilterBar from '@/shared/components/FilterBar';
import Pagination from '@/shared/components/Pagination';
import { LabeledIconButton } from '@/shared/components/Button/LabeledIconButton';
import { useDispatch, useSelector } from 'react-redux';
import { hasPermissions } from '@/app/store/store.slice';
import { selectUser } from '@/app/store/store.selectors';
import {
  fetch__Module__List,
  reset__Module__List,
  select__Module__ListState,
  select__Module__List
} from '@/features/Private/__section__/__module__/store/__module__.slice.jsx';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
/*@slot:imports*/

const entriesOptions = [
  { _id: 10, name: '10 __T_perPage__' },
  { _id: 50, name: '50 __T_perPage__' },
  { _id: 100, name: '100 __T_perPage__' },
  { _id: 200, name: '200 __T_perPage__' },
  { _id: 500, name: '500 __T_perPage__' }
];

const DEFAULT_LIMIT = entriesOptions[0]._id;

const populate = [
  /*@slot:populate*/
  'last_user',
];

function __Module___list() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector(selectUser);
  const listState = useSelector(select__Module__ListState);
  const list = useSelector(select__Module__List);
  const { t } = useTranslation();
  const limit = Number(listState?.limit) || DEFAULT_LIMIT;
  const page = Number(listState?.page) || 1;
  const sort = listState?.sort || {};
  const maxPage = Number(listState?.maxPage) || 1;
  const total = Number(listState?.total) || 0;
  const [permissions, setPermissions] = useState({});

  const columns = [
    { header: t('Common.Table.Number'), type: 'index', className: 'pl-4', sortable: false },
    /*@slot:headers*/
  ];

  const getList = useCallback(
    (overrides = {}) => {
      const payload = {
        populate,
        ...overrides
      };
      return dispatch(fetch__Module__List(payload)).unwrap().catch(() => { });
    },
    [dispatch]
  );

  function handleDocPerPageChange(value) {
    const newLimit = Number(value) || DEFAULT_LIMIT;
    if (newLimit === limit) return;
    getList({
      page: 1,
      limit: newLimit,
      count: true
    });
  }

  function sortColumn(field) {
    if (!field) return;
    const current = sort?.[field] || 0;
    const next = current === 1 ? -1 : 1;
    const newSort = { [field]: next };
    getList({
      page: 1,
      sort: newSort,
      count: true
    });
  }

  function goToPage(targetPage) {
    const safePage = Math.min(Math.max(1, targetPage), Math.max(1, maxPage || 1));
    if (safePage === page) return;
    getList({
      page: safePage,
      count: false
    });
  }

  function navPage(next) {
    goToPage(next ? page + 1 : page - 1);
  }

  function handleSearch(filters) {
    getList({
      page: 1,
      search: filters,
      count: true
    });
  }

  useEffect(() => {
    if (!user) {
      setPermissions({});
      dispatch(reset__Module__List());
      return;
    }

    const tempPermissions = {
      read: hasPermissions(user, ['read___module__']),
      update: hasPermissions(user, ['update___module__']),
      delete: hasPermissions(user, ['delete___module__'])
    };

    setPermissions(tempPermissions);
    getList({
      count: true
    });
  }, []);

  const handleSort = sortColumn;
  const handlePrev = () => navPage(false);
  const handleNext = () => navPage(true);

  return (
    <>
      <div className="px-2 py-1 sm:py-2 xl:py-4 ">
        <PageHeader title={t('Common.List.Title', { entity: t('Modules.__module__.Title') })} />
        <div className="inline-block max-w-full min-w-full align-middle">
          <FilterBar
            searchFields={[
              /*@slot:searchFields*/
              { id: 'last_user', name: t('Common.Form.LastUser'), type: 'string' },
              { id: 'createdAt', name: t('Common.Form.CreatedAt'), type: 'datetime-local' },
              { id: 'updatedAt', name: t('Common.Form.UpdatedAt'), type: 'datetime-local' }
            ]}
            right={
              <div className="flex gap-1">
                {hasPermissions(user, ['report___module__']) && (
                  <LabeledIconButton
                    id="print_id"
                    text={t('Common.Report')}
                    icon="Print"
                    description={t('Common.Report')}
                    variant="outlined"
                    color="primary"
                    position="start"
                    onClick={() => navigate('../__module__/report')}
                    sx={{ height: '40px' }}
                  />
                )}
                {hasPermissions(user, ['create___module__']) && (
                  <LabeledIconButton
                    id="new_id"
                    text={t('Common.New', { entity: t('Modules.__module__.Entity') })}
                    icon="Add"
                    description={t('Common.New', { entity: t('Modules.__module__.Entity') })}
                    variant="contained"
                    color="primary"
                    position="start"
                    onClick={() => navigate('../__module__/create')}
                    sx={{ height: '40px' }}
                  />
                )}
              </div>
            }
            onSearch={handleSearch}
          />
          <DataTable
            columns={columns}
            data={list}
            sort={sort}
            onSort={handleSort}
            rowNumberOffset={(page - 1) * limit}
            renderActions={(row) => <OptionsRUD id={row._id} model="__module__" permissions={permissions} />}
          />
          <Pagination
            page={page}
            maxPage={maxPage}
            total={total}
            limit={limit}
            setLimit={handleDocPerPageChange}
            onPrev={handlePrev}
            onNext={handleNext}
            onGoTo={goToPage}
            entriesOptions={entriesOptions}
          />
        </div>
      </div>
    </>
  );
}

export default __Module___list;
