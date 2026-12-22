import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { IonButton, IonIcon, IonItem, IonLabel, IonText } from '@ionic/react';
import { attach, close } from 'ionicons/icons';
import client from '@/api';
import { resizeImage } from '@/shared/utils/image';

const FilesUpload = forwardRef(function FilesUpload(
  { label = '', files = [], setFiles, maxFiles = 1, accept = '*', maxSize = 5, resize = true, maxSizeImage = 0.5 },
  ref
) {
  const input = useRef(null);
  const [localFiles, setLocalFiles] = useState([]);
  const [removed, setRemoved] = useState([]);
  const [error, setError] = useState('');

  const pick = event => {
    const picked = [...event.target.files];
    event.target.value = '';
    if (picked.some(file => file.size > maxSize * 1024 * 1024)) return setError(`__T_fileTooLarge__ ${maxSize} MB`);
    if (files.length + localFiles.length + picked.length > maxFiles) return setError(`__T_tooManyFiles__ ${maxFiles}`);
    setError('');
    setLocalFiles(current => [...current, ...picked]);
  };

  const removeStored = file => {
    setRemoved(current => [...current, file._id]);
    setFiles(files.filter(item => item._id !== file._id));
  };

  useImperativeHandle(ref, () => ({
    localFiles,
    // Removed files are only deleted from storage when the record is saved.
    async uploadFilesComponent() {
      for (const id of removed) await client.delete(`/files/delete/${id}`);
      setRemoved([]);
      if (!localFiles.length) return [];
      const form = new FormData();
      for (const file of localFiles) {
        const large = file.type.startsWith('image/') && file.size > maxSizeImage * 1024 * 1024;
        form.append('files', resize && large ? await resizeImage(file) : file);
      }
      const { data } = await client.post('/files/upload', form, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 180000 });
      setLocalFiles([]);
      return data;
    }
  }));

  const row = (key, name, onRemove) => (
    <div key={key} className="flex items-center justify-between gap-2">
      <span className="truncate">{name}</span>
      <IonButton fill="clear" color="danger" onClick={onRemove}>
        <IonIcon slot="icon-only" icon={close} />
      </IonButton>
    </div>
  );

  return (
    <IonItem>
      <IonLabel className="ion-text-wrap">
        <p className="font-semibold">{label}</p>
        {files.map(file => row(file._id, file.name, () => removeStored(file)))}
        {localFiles.map((file, index) => row(`${file.name}-${index}`, file.name, () => setLocalFiles(localFiles.filter((_, i) => i !== index))))}
        <input ref={input} type="file" hidden multiple={maxFiles > 1} accept={accept === '*' ? undefined : accept} onChange={pick} />
        <IonButton fill="outline" size="small" onClick={() => input.current.click()}>
          <IonIcon slot="start" icon={attach} />
          __T_addFile__
        </IonButton>
        {error && <IonText color="danger"><p>{error}</p></IonText>}
      </IonLabel>
    </IonItem>
  );
});

export default FilesUpload;
