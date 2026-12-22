import React, { useState, useEffect, useRef } from 'react';
import * as XLSX from 'xlsx';
import logo from '@/assets/logo.png';
import { useDispatch } from 'react-redux';
import { setLoading, showErrors } from '@/app/store/store.slice';
import { list__Module__ } from '@/features/Private/__section__/__module__/api';
import MultiCheckbox from '@/shared/components/Multicheckbox';
import Select from '@/shared/components/Select1';
import Icon from '@/shared/components/Icon';
import './__Module___report.css';
import SearchBar from '@/shared/components/SearchBar';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
/*@slot:imports*/

function __Module___report() {
  const dispatch = useDispatch();
  const htmlReport = useRef(null);
  const { t } = useTranslation();
  const [rangoTiempo, setRangoTiempo] = useState('hoy');
  const [fechaInicio, setFechaInicio] = useState();
  const [fechaFin, setFechaFin] = useState();
  const [camposSeleccionados, setCamposSeleccionados] = useState([
    /*@slot:defaultColumns*/
  ]);
  const [list, setList] = useState([]);
  const [find, setFind] = useState({});
  const [total, setTotal] = useState(0);

  const populate = [
    /*@slot:populate*/
    'last_user'
  ];

  const optionsRango = [
    { _id: 'hoy', name: t('Common.DateRanges.Today') },
    { _id: 'ultimaSemana', name: t('Common.DateRanges.LastWeek') },
    { _id: 'ultimoMes', name: t('Common.DateRanges.LastMonth') },
    { _id: 'personalizado', name: t('Common.DateRanges.CustomRange') }
  ];

  const campos = [
    /*@slot:columns*/
    { _id: "last_user", name: t('Common.Form.LastUser') },
    { _id: "createdAt", name: t('Common.Form.CreatedAt') },
    { _id: "updatedAt", name: t('Common.Form.UpdatedAt') },
  ];

  async function getList(query) {
    dispatch(setLoading(true));
    try {
      const { list, count } = await list__Module__({
        ...query,
        // A report covers every matching record, not one page.
        limit: 0,
        populate,
        count: true
      });
      setList(list);
      setTotal(typeof count === 'number' ? count : 0);
    } catch (e) {
      dispatch(showErrors([t('Common.Errors.ReadFailed')]));
    } finally {
      dispatch(setLoading(false));
    }
  }

  function calcularRangoFechas() {
    let fechaI, fechaF;
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    switch (rangoTiempo) {
      case 'hoy':
        fechaI = new Date(hoy);
        fechaF = new Date(hoy);
        break;
      case 'ultimaSemana':
        fechaI = new Date(hoy);
        fechaI.setDate(hoy.getDate() - 7);
        fechaF = new Date(hoy);
        break;
      case 'ultimoMes':
        fechaI = new Date(hoy.getFullYear(), hoy.getMonth() - 1, hoy.getDate());
        fechaF = new Date(hoy);
        break;
      case 'personalizado':
        fechaI = new Date(`${fechaInicio}T00:00:00`);
        fechaF = new Date(`${fechaFin}T00:00:00`);
        break;
      default:
        break;
    }

    fechaF.setHours(23, 59, 59, 999);
    return { fechaI, fechaF };
  }

  function generarReport(type) {
    if (type === 'PDF') {
      window.print();
    } else if (type === 'EXCEL') {
      downloadEXCEL();
    }
  }

  function downloadEXCEL() {
    const dates = [];
    const headersRow = [t('Common.Table.Number')];
    campos.forEach(c => {
      if (camposSeleccionados.includes(c._id)) headersRow.push(c.name);
    });
    dates.push(headersRow);

    list.forEach((i, index) => {
      const r = {};
      try {
        /*@slot:excel*/
        if (camposSeleccionados.includes('last_user')) r.last_user = i?.last_user?.name;
        if (camposSeleccionados.includes('createdAt')) r.createdAt = new Date(i?.createdAt).toLocaleString('__LOCALE__');
        if (camposSeleccionados.includes('updatedAt')) r.updatedAt = new Date(i?.updatedAt).toLocaleString('__LOCALE__');

        const row = [index + 1];
        campos.forEach(c => {
          if (camposSeleccionados.includes(c._id)) row.push(r[c._id]);
        });
        dates.push(row);
      } catch (e) {
        console.log(e);
      }
    });

    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.aoa_to_sheet(dates);
    XLSX.utils.book_append_sheet(workbook, worksheet, '__T_sheet__');
    const fechaActual = new Date();
    const nombreArchivo = `__module___${fechaActual.toLocaleDateString().replace(/\//g, '-')}_${fechaActual
      .toLocaleTimeString()
      .replace(/:/g, '-')}`;
    XLSX.writeFile(workbook, `${nombreArchivo}.xlsx`);
    setTimeout(() => {
      dispatch(setLoading(false));
    }, 1000);
  }

  function search(obj) {
    const rangoF = calcularRangoFechas();
    setFind(obj);
    getList({
      search: obj,
      find: {
        createdAt: { $gte: rangoF.fechaI, $lte: rangoF.fechaF }
      },
      count: true
    });
  }

  useEffect(() => {
    const rangoF = calcularRangoFechas();
    getList({
      search: find,
      find: {
        createdAt: { $gte: rangoF.fechaI, $lte: rangoF.fechaF }
      },
      count: true
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rangoTiempo, fechaInicio, fechaFin]);

  return (
    <div>
      <div className="px-2 py-1 sm:py-2 xl:py-4 no-print">
        <div className="bg-gray-50 px-1 py-0.5 sm:py-0.5 2xl:py-1 sm:flex flex flex-wrap-reverse sm:items-center w-full">
          <div className="sm:flex-auto">
            <h1 className="text-balance 2xl:text-xl sm:text-lg text-sm mt-2 sm:mt-0 font-semibold text-gray-900 uppercase">
              {t('Common.ReportOf', { entity: t('Modules.__module__.Title') })}
            </h1>
          </div>
          <div className="mt-0 sm:ml-16 ml-4 sm:flex-none">
            <Link
              to="../__module__/list"
              type="button"
              className="inline-flex items-center justify-center rounded-md border border-transparent bg-transparent px-4 py-2 text-sm font-medium text-black shadow-sm hover:bg-blue-600 hover:text-white focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 sm:w-auto"
            >
              <Icon name="ArrowLeftCircleIcon" className="2xl:h-6 2xl:w-6 sm:mr-4 mr-1 sm:h-5 sm:w-5 h-4 w-4" />
              {t('Common.Back')}
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between sm:gap-x-6 gap-x-2 sm:gap-y-4 sm:py-2 sm:flex-nowra">
          <div className="flex items-center">
            <Select
              label={t('Common.TimeRange')}
              className="ml-2"
              options={optionsRango}
              value={rangoTiempo}
              setValue={setRangoTiempo}
            />
          </div>

          <div className="shadow-sm sm:px-4 sm:text-sm text-xs mt-4 sm:mt-0">
            {rangoTiempo === 'personalizado' && (
              <div className="flex gap-x-2">
                <div className="w-1/2">
                  <label className="block sm:text-sm text-xs font-medium text-gray-800">{t('Common.From')}</label>
                  <input
                    required
                    type="date"
                    value={fechaInicio}
                    onChange={e => setFechaInicio(e.target.value)}
                    className="sm:text-sm text-xs focus:ring-blue-300 focus:border-blue-300 block w-full shadow-sm border border-gray-300 rounded-md"
                  />
                </div>
                <div className="w-1/2">
                  <label className="block sm:text-sm text-xs font-medium text-gray-800">{t('Common.To')}</label>
                  <input
                    required
                    type="date"
                    value={fechaFin}
                    onChange={e => setFechaFin(e.target.value)}
                    className="sm:text-sm text-xs focus:ring-blue-300 focus:border-blue-300 block w-full shadow-sm border border-gray-300 rounded-md"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        <hr className="my-2" />

        <MultiCheckbox
          label={t('Common.VisibleColumns')}
          values={camposSeleccionados}
          setValues={setCamposSeleccionados}
          options={campos}
        />

        <div className="mt-2 sm:mt-0 flex flex-wrap items-center justify-between sm:gap-x-6 sm:gap-y-4 sm:py-2 sm:flex-nowra">
          <div className="flex items-center">
            <SearchBar
              fields={[
                /*@slot:searchFields*/
                { id: 'last_user', name: t('Common.Form.LastUser'), type: 'string' },
                { id: 'createdAt', name: t('Common.Form.CreatedAt'), type: 'datetime-local' },
                { id: 'updatedAt', name: t('Common.Form.UpdatedAt'), type: 'datetime-local' }
              ]}
              search={e => search(e)}
            />
          </div>
          <div className="shadow-sm sm:px-2 px-4">
            <div className="justify-end">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex mx-2 mt-2 sm:mt-0 items-center sm:gap-x-1.5 gap-x-1 rounded-md bg-blue-600 px-3 py-2 sm:text-sm text-xs font-semibold text-white shadow-sm hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                <Icon name="PrinterIcon" className="-ml-0.5 sm:h-5 sm:w-5 h-4 w-4" aria-hidden="true" />
                {t('Common.Print')}
              </button>
              <button
                type="button"
                onClick={() => generarReport('PDF')}
                className="inline-flex mx-2 mt-2 sm:mt-0 items-center sm:gap-x-1.5 gap-x-1 rounded-md bg-orange-600 px-3 py-2 sm:text-sm text-xs font-semibold text-white shadow-sm hover:bg-orange-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
              >
                <Icon name="DocumentIcon" className="-ml-0.5 sm:h-5 sm:w-5 h-4 w-4" aria-hidden="true" />
                {t('Common.SavePdf')}
              </button>
              <button
                type="button"
                onClick={() => generarReport('EXCEL')}
                className="inline-flex mx-2 mt-2 sm:mt-0 items-center sm:gap-x-1.5 gap-x-1 rounded-md bg-green-600 px-3 py-2 sm:text-sm text-xs font-semibold text-white shadow-sm hover:bg-green-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-green-600"
              >
                <Icon name="DocumentChartBarIcon" className="-ml-0.5 sm:h-5 sm:w-5 h-4 w-4" aria-hidden="true" />
                {t('Common.Download', { entity: 'Excel' })}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ===== ZONA IMPRIMIBLE ===== */}
      <div ref={htmlReport} className="printable-page">
        <div className="report-header">
          <img src={logo} alt="Logo" />
          <h1>{t('Common.ReportOf', { entity: t('Modules.__module__.Title') })}</h1>
          <h2>{t('Common.Date')}: {new Date(Date.now()).toLocaleDateString()}</h2>
        </div>

        <img src={logo} alt="" className="watermark" />

        <div className="before-table">
          {rangoTiempo === 'personalizado' ? (
            <div className="rango-tiempo">
              <p>
                <strong>{t('Common.From')}</strong> {new Date(fechaInicio).toLocaleDateString()}
              </p>
              <p style={{ marginLeft: '10px' }}>
                <strong>{t('Common.To')}</strong> {new Date(fechaFin).toLocaleDateString()}
              </p>
            </div>
          ) : (
            <div className="rango-tiempo">
              <p>
                {t('Common.RecordsOf')}{' '}
                <strong>{optionsRango.find(x => x._id === rangoTiempo)?.name}</strong>
              </p>
            </div>
          )}
          <p className="total-registros">
            <strong>{total}</strong>: {t('Common.RecordsCount')}
          </p>
        </div>

        <div className="overflow-x-auto shadow-lg rounded-lg">
          {/* Tabla (usa estilos de report.css) */}
          <table className="report-table mt-4 hidden sm:table">
            <thead>
              <tr>
                <th>{t('Common.Table.Number')}</th>
                {campos.map(
                  (c, index) =>
                    camposSeleccionados.includes(c._id) && <th key={index}>{c.name}</th>
                )}
              </tr>
            </thead>
            <tbody>
              {list.map((record, index) => (
                <tr key={index}>
                  <td>{index + 1}</td>
                  {/*@slot:cells*/}
                  {camposSeleccionados.includes('last_user') && (
                    <td>{record?.last_user?.name}</td>
                  )}
                  {camposSeleccionados.includes('createdAt') && (
                    <td>{new Date(record?.createdAt).toLocaleString('__LOCALE__')}</td>
                  )}
                  {camposSeleccionados.includes('updatedAt') && (
                    <td>{new Date(record?.updatedAt).toLocaleString('__LOCALE__')}</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>

          {/* Tarjetas visibles solo en móvil */}
          <div className="sm:hidden space-y-4 mt-4">
            {list.map((record, index) => (
              <div
                key={index}
                className="bg-white shadow rounded-lg p-4 border border-gray-200"
              >
                <p className="text-xs font-semibold text-gray-600 mb-2">{t('Common.Table.Number')} {index + 1}</p>
                <div className="space-y-1">
                  {/*@slot:cards*/}
                  {camposSeleccionados.includes('last_user') && (
                    <p className="text-xs">
                      <strong>{t('Common.Form.LastUser')}:</strong> {record?.last_user?.name}
                    </p>
                  )}
                  {camposSeleccionados.includes('createdAt') && (
                    <p className="text-xs">
                      <strong>{t('Common.Form.CreatedAt')}:</strong>{' '}
                      {new Date(record?.createdAt).toLocaleString('__LOCALE__')}
                    </p>
                  )}
                  {camposSeleccionados.includes('updatedAt') && (
                    <p className="text-xs">
                      <strong>{t('Common.Form.UpdatedAt')}:</strong>{' '}
                      {new Date(record?.updatedAt).toLocaleString('__LOCALE__')}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* ===== FIN ZONA IMPRIMIBLE ===== */}
    </div>
  );
}

export default __Module___report;
