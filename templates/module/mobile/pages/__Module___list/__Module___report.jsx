import { useState } from 'react';
import {
  IonButton, IonButtons, IonContent, IonHeader, IonItem, IonSelect, IonSelectOption, IonTitle, IonToolbar, useIonAlert
} from '@ionic/react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useDispatch } from 'react-redux';
import * as XLSX from 'xlsx';
import { setLoading } from '@/app/store/store.slice';
import { list__Module__ } from '@/features/Private/__section__/__module__/api';
import Input from '@/shared/components/Input';
import MultiCheckbox from '@/shared/components/MultiCheckbox';
import { formatDateTime, today } from '@/shared/utils/format';
import { dateRange } from '@/shared/utils/range';
/*@slot:imports*/

const populate = [
  /*@slot:populate*/
  'last_user'
];

const columns = [
  /*@slot:columns*/
  { _id: 'createdAt', name: '__T_createdAt__' },
  { _id: 'updatedAt', name: '__T_updatedAt__' }
];

function toRow(doc) {
  const r = {};
  /*@slot:excel*/
  r.createdAt = formatDateTime(doc?.createdAt);
  r.updatedAt = formatDateTime(doc?.updatedAt);
  return r;
}

export default function __Module___report({ onClose }) {
  const dispatch = useDispatch();
  const [alert] = useIonAlert();
  const [period, setPeriod] = useState('month');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [visible, setVisible] = useState([
    /*@slot:defaultColumns*/
  ]);

  const warn = message => alert({ header: '__T_error__', message, buttons: ['__T_accept__'] });

  async function generate(format) {
    if (period === 'custom' && (!from || !to)) return warn('__T_pickDates__');
    if (!visible.length) return warn('__T_pickColumns__');
    dispatch(setLoading(true));
    try {
      const { list } = await list__Module__({ limit: 0, populate, find: { createdAt: dateRange(period, from, to) } });
      const selected = columns.filter(column => visible.includes(column._id));
      const head = ['__T_no__', ...selected.map(column => column.name)];
      const body = list.map((doc, index) => {
        const row = toRow(doc);
        return [index + 1, ...selected.map(column => row[column._id] ?? '')];
      });
      const fileName = `__module___${today()}`;
      if (format === 'pdf') {
        const pdf = new jsPDF({ orientation: 'landscape' });
        pdf.text('__T_reportOf__ __ModuleLabel__', 14, 14);
        autoTable(pdf, { head: [head], body, startY: 20 });
        pdf.save(`${fileName}.pdf`);
      } else {
        const book = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([head, ...body]), '__T_sheet__');
        XLSX.writeFile(book, `${fileName}.xlsx`);
      }
    } catch (error) {
      warn(error?.response?.data?.message ?? '__T_reportFailed__');
    } finally {
      dispatch(setLoading(false));
    }
  }

  return (
    <>
      <IonHeader>
        <IonToolbar>
          <IonTitle>__T_reportOf__ __ModuleLabel__</IonTitle>
          <IonButtons slot="end">
            <IonButton color="danger" onClick={onClose}>__T_close__</IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        <IonItem>
          <IonSelect label="__T_timeRange__" labelPlacement="floating" value={period} onIonChange={e => setPeriod(e.detail.value)}>
            <IonSelectOption value="today">__T_today__</IonSelectOption>
            <IonSelectOption value="week">__T_lastWeek__</IonSelectOption>
            <IonSelectOption value="month">__T_lastMonth__</IonSelectOption>
            <IonSelectOption value="custom">__T_customRange__</IonSelectOption>
          </IonSelect>
        </IonItem>
        {period === 'custom' && (
          <>
            <Input label="__T_from__" type="date" labelPlacement="stacked" value={from} setValue={setFrom} />
            <Input label="__T_to__" type="date" labelPlacement="stacked" value={to} setValue={setTo} />
          </>
        )}
        <MultiCheckbox label="__T_visibleColumns__" options={columns} value={visible} setValue={setVisible} />
        <div className="ion-padding">
          <IonButton onClick={() => generate('pdf')}>PDF</IonButton>
          <IonButton color="success" onClick={() => generate('excel')}>Excel</IonButton>
        </div>
      </IonContent>
    </>
  );
}
