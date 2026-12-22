import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import PageHeader from "@/shared/components/Header";
import Error from "@/shared/components/Error";
import { LabeledIconButton } from "@/shared/components/Button/LabeledIconButton";
import "./__Module___form.css";
import { useDispatch } from "react-redux";
import { setLoading, showErrors, showSuccess } from "@/app/store/store.slice";
import {
  create__Module__,
  update__Module__,
  get__Module__ById,
  /*@slot:apiImports*/
} from "@/features/Private/__section__/__module__/api";
import { useTranslation } from 'react-i18next';
/*@slot:imports*/

export default function __Module___form() {
  //essentials
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [errors, set_errors] = useState([]);

  //fields
  const [record, set_record] = useState({
    /*@slot:fieldsModel*/
    last_user: null,
  });
  /*@slot:extraStates*/

  /*@slot:foreigns*/
  const setValue = (field, value) => set_record(current => ({ ...current, [field]: value }));

  async function getForeigns() {
    dispatch(setLoading(true));
    Promise.all([
      /*@slot:callForeigns*/
    ]).finally(() => {
      dispatch(setLoading(false));
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    var errors = [];
    /*@slot:validations*/
    if (errors.length == 0) {
      dispatch(setLoading(true));
      try {
        /*@slot:beforeSend*/
      } catch {
        dispatch(setLoading(false));
        dispatch(showErrors([t('Common.Errors.UploadFailed')]));
        return;
      }
      const payload = { ...record };
      /*@slot:payload*/
      if (id) {
        update__Module__(id, { data: payload })
          .then(() => {
            dispatch(
              showSuccess({
                message: t('Common.Success.Updated', { entity: t('Modules.__module__.Entity') }),
                redirect: "/dashboard/__module__/list",
                navigate,
              })
            );
          })
          .catch((e) => {
            const errorMessage =
              e?.response?.data?.message || t('Common.Errors.UpdateFailed', { entity: t('Modules.__module__.Entity') });
            set_errors([errorMessage]);
            dispatch(showErrors([errorMessage]));
          })
          .finally(() => dispatch(setLoading(false)));
      } else {
        create__Module__(payload)
          .then(() => {
            dispatch(
              showSuccess({
                message: t('Common.Success.Created', { entity: t('Modules.__module__.Entity') }),
                redirect: "/dashboard/__module__/list",
                navigate,
              })
            );
          })
          .catch((e) => {
            const errorMessage =
              e?.response?.data?.message || t('Common.Errors.CreateFailed', { entity: t('Modules.__module__.Entity') });
            set_errors([errorMessage]);
            dispatch(showErrors([errorMessage]));
          })
          .finally(() => dispatch(setLoading(false)));
      }
    } else {
      set_errors([errors[0]]);
      dispatch(showErrors(errors));
    }
  }


  useEffect(() => {
    getForeigns();
    if (id) {
      dispatch(setLoading(true));
      get__Module__ById(id, {
        query: {
          find: { _id: id },
        },
      })
        .then((r) => {
          const fetchedData = r || {};
          const update = Object.keys(record).reduce((acc, key) => {
            acc[key] =
              Object.prototype.hasOwnProperty.call(fetchedData, key) &&
                fetchedData[key] !== null
                ? fetchedData[key]
                : record[key];
            return acc;
          }, {});
          /*@slot:convertRead*/
          set_record(update);
        })
        .finally(() => dispatch(setLoading(false)));
    }
  }, [id]);

  return (
    <>
      <div className="px-2 py-1 sm:py-2 xl:py-4">
        <PageHeader
          title={id ? `${t('Common.Form.Update', { entity: t('Modules.__module__.Entity') })}` : `${t('Common.Form.Create', { entity: t('Modules.__module__.Entity') })}`}
          backTo="../__module__/list"
        />
        <div className="sm:mt-3 2xl:mt-4 mt-1 bg-gray-50 rounded-lg border border-gray-200">
          <Error title={t('Common.FormError')} errors={errors} />
          <form onSubmit={handleSubmit} className="space-y-8 divide-y divide-gray-200">
            <div className="px-4 py-4">
              <div className="grid 2xl:grid-cols-5 lg:grid-cols-4 sm:grid-cols-2 grid-cols-1 2xl:gap-4 sm:gap-2 gap-1">
                {/*@slot:inputs*/}
              </div>
            </div>
            <div className="p-2">
              <div className="flex justify-end gap-2">
                <LabeledIconButton
                  id="cancel_id"
                  text={t('Common.Cancel')}
                  description={t('Common.Cancel')}
                  variant="outlined"
                  color="primary"
                  position="start"
                  onClick={() => navigate("../__module__/list")}
                />
                <LabeledIconButton
                  id="accept_id"
                  text={t('Common.Accept')}
                  description={t('Common.Accept')}
                  variant="contained"
                  color="primary"
                  position="start"
                  type="submit"
                />
              </div>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
