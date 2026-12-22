import React, { useState, useImperativeHandle, forwardRef, useEffect } from 'react';
import { Box, Paper, Typography, IconButton } from '@mui/material';
import { InsertDriveFile, Delete as DeleteIcon, CloudUpload, CloudDownload, Add as AddIcon } from '@mui/icons-material';
import client from "@/api";
import Swal from 'sweetalert2';
import "./FilesUpload.css";
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { setLoading } from '@/app/store/store.slice';

const FilesUpload = forwardRef(({
  label = "", name = "fileInput", files = [], setFiles, maxFiles = 1, accept = "*", maxSize = 5,
  resize = true, maxSizeImage = 0.5, maxWidth = 1920, maxHeight = 1080, quality = 0.7
}, ref) => {
  const { t } = useTranslation();
  const isFileSizeValid = (file) => file.size <= 1024 * 1024 * maxSize;
  const alert = (title, text, icon = 'error') =>
    Swal.fire({ title, text, icon, confirmButtonText: t('Component.Common.Ok'), confirmButtonColor: icon === 'error' ? 'red' : 'green' });
  const [localFiles, setLocalFiles] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [filesToDelete, setFilesToDelete] = useState([]);
  const dispatch = useDispatch();

  const isValidFileType = (file) => {
    if (accept === '*') return true;
    return accept.split(',').map(type => type.trim().toLowerCase()).some(type => {
      if (type.startsWith('.')) return file.name.toLowerCase().endsWith(type);
      return type.endsWith('/*') ? file.type.startsWith(type.slice(0, -1)) : file.type === type;
    });
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleMouseMove = (event) => {
    const { clientX, clientY } = event;
    const { top, right, bottom, left } = event.currentTarget.getBoundingClientRect();
    if (clientX < left || clientX > right || clientY < top || clientY > bottom) setIsDragging(false);
  };

  const handleDragEnter = (event) => {
    event.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    if (!event.currentTarget.contains(event.relatedTarget)) setIsDragging(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const droppedFiles = Array.from(event.dataTransfer.files);
    let validFiles = droppedFiles.filter(isValidFileType);
    const invalidFiles = droppedFiles.filter(file => !isValidFileType(file));
    validFiles = validFiles.filter(isFileSizeValid);
    const oversizedFiles = droppedFiles.filter(file => !isFileSizeValid(file));
    if (oversizedFiles.length > 0) {
      alert(t('Component.FilesUpload.TooLargeTitle'), t('Component.FilesUpload.TooLargeText', { maxSize }));
    }
    if (invalidFiles.length > 0) {
      alert(t('Component.FilesUpload.InvalidTitle'), t('Component.FilesUpload.InvalidText'));
    }
    if (validFiles.length > 0) {
      if (!checkMaxFilesLimit(validFiles)) checkForDuplicateFiles(validFiles);
    }
  };

  const checkForDuplicateFiles = (newFiles) => {
    newFiles.forEach(newFile => {
      if (localFiles.some(file => file.name === newFile.name)) {
        alert(t('Component.FilesUpload.DuplicateTitle'), t('Component.FilesUpload.DuplicateText', { name: newFile.name }), 'warning');
      }
    });
    const filteredNewFiles = newFiles.filter(newFile => !localFiles.some(file => file.name === newFile.name));
    setLocalFiles([...localFiles, ...filteredNewFiles]);
  };

  const checkMaxFilesLimit = (newFiles) => {
    const totalFiles = newFiles.length + localFiles.length + files.length;
    if (totalFiles > maxFiles) {
      alert(t('Component.FilesUpload.LimitTitle'), t('Component.FilesUpload.LimitText', { maxFiles }));
      return true;
    }
    return false;
  };

  const handleFileChange = (event) => {
    const selected = Array.from(event.target.files);
    const newFiles = selected.filter(isFileSizeValid);
    const oversizedFiles = selected.filter(file => !isFileSizeValid(file));
    if (oversizedFiles.length > 0) {
      alert(t('Component.FilesUpload.TooLargeTitle'), t('Component.FilesUpload.TooLargeText', { maxSize }));
    }
    if (!checkMaxFilesLimit(newFiles)) checkForDuplicateFiles(newFiles);
    event.target.value = '';
  };

  const truncateFileName = (name) => name.length > 8 ? `${name.substring(0, 8)}...` : name;

  const removeFile = (index) => setLocalFiles(localFiles.filter((_, fileIndex) => fileIndex !== index));

  function resizeImage(file, maxWidth, maxHeight) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.src = URL.createObjectURL(file);
      image.onload = () => {
        let width = image.width;
        let height = image.height;
        const aspectRatio = width / height;
        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            width = maxWidth;
            height = maxWidth / aspectRatio;
          } else {
            height = maxHeight;
            width = maxHeight * aspectRatio;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(image, 0, 0, width, height);
        canvas.toBlob(blob => {
          if (blob) resolve(new File([blob], file.name, { type: 'image/jpeg', lastModified: Date.now() }));
          else reject(new Error('Canvas to Blob failed'));
        }, 'image/jpeg', quality);
      };
      image.onerror = error => reject(error);
    });
  }

  async function uploadFilesComponent() {
    for (const file of filesToDelete) {
      await client.delete(`/files/delete/${file._id}`);
    }
    if (localFiles.length === 0) return [];
    const formData = new FormData();
    for (const file of localFiles) {
      if (resize) {
        if (file.type.includes('image/') && (file.size > (maxSizeImage * 1000000) || file.width > maxWidth || file.height > maxHeight)) {
          const resized = await resizeImage(file, maxWidth, maxHeight).catch(() => file);
          formData.append('files', resized);
        } else {
          formData.append('files', file);
        }
      } else {
        formData.append('files', file);
      }
    }
    try {
      dispatch(setLoading(true));
      // A failed upload must reach the form, so the record is not saved without its files.
      const response = await client.post('/files/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 180000 });
      setLocalFiles([]);
      return response.data;
    } finally {
      dispatch(setLoading(false));
    }
  }

  const deleteFile = (file) => {
    Swal.fire({
      title: t('Component.FilesUpload.DeleteTitle'),
      text: t('Component.FilesUpload.DeleteText'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: 'red',
      confirmButtonText: t('Component.FilesUpload.ConfirmDelete'),
      cancelButtonText: t('Common.Cancel')
    }).then((result) => { if (result.isConfirmed) setFilesToDelete(prev => [...prev, file]); });
  };

  const addMoreFiles = () => document.getElementById(name).click();

  useImperativeHandle(ref, () => ({ uploadFilesComponent, localFiles }));

  useEffect(() => { setFiles(files.filter(file => !filesToDelete.includes(file))); }, [filesToDelete]);

  useEffect(() => {
    const handleDragEnd = () => setIsDragging(false);
    window.addEventListener('dragend', handleDragEnd);
    return () => window.removeEventListener('dragend', handleDragEnd);
  }, []);

  const renderThumbnail = (file, index, isInitial = false) => {
    const borderClass = !isInitial ? "border-inner-dashed" : "";
    if (file.type?.startsWith('image/')) {
      const srcImg = isInitial ? file.url : URL.createObjectURL(file);
      return (
        <Box key={index} className={borderClass} sx={{ position: 'relative', borderRadius: 2, boxShadow: 6, width: 112, height: 112 }}>
          <Box component="img" src={srcImg} alt={file.name} sx={{ width: 112, height: 112, objectFit: 'cover', borderRadius: 2 }} />
          {renderFileDetails(file, index, isInitial)}
        </Box>
      );
    }
    return (
      <Box key={index} className={borderClass} sx={{ position: 'relative', borderRadius: 2, boxShadow: 6, width: 112, height: 112, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <InsertDriveFile sx={{ width: 112, height: 112, color: 'text.disabled', borderRadius: 2 }} />
        {renderFileDetails(file, index, isInitial)}
      </Box>
    );
  };

  const renderFileDetails = (file, index, isInitial) => (
    <>
      <Box sx={{ position: 'absolute', bottom: 0, width: '100%', bgcolor: 'rgba(107,114,128,0.5)', color: '#fff', fontSize: 12, px: 0.5, borderBottomLeftRadius: 8, borderBottomRightRadius: 8 }}>
        {truncateFileName(file.name)}
      </Box>
      {isInitial ? (
        <>
          <Box component="a" href={file.url} download target="_blank" rel="noreferrer"
               sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'rgba(34,197,94,0.8)', borderRadius: '999px', '&:hover': { bgcolor: '#fff' } }}>
            <CloudDownload sx={{ width: 40, height: 40, p: 1, color: '#fff', '&:hover': { color: 'success.main' } }} />
          </Box>
          <IconButton size="small" onClick={() => deleteFile(file)} sx={{ position: 'absolute', top: 0, right: 0, m: 0.5, bgcolor: 'rgba(239,68,68,0.8)', '&:hover': { bgcolor: '#fff' } }}>
            <DeleteIcon sx={{ width: 20, height: 20, color: '#fff', '&:hover': { color: 'error.main' } }} />
          </IconButton>
        </>
      ) : (
        <IconButton size="small" onClick={() => removeFile(index)} sx={{ position: 'absolute', top: 0, right: 0, m: 0.5, bgcolor: 'rgba(239,68,68,0.8)', '&:hover': { bgcolor: '#fff' } }}>
          <DeleteIcon sx={{ width: 20, height: 20, color: '#fff', '&:hover': { color: 'error.main' } }} />
        </IconButton>
      )}
    </>
  );

  return (
    <>
      <Typography variant="body2" color="text.primary" sx={{ mb: 1 }}>{label}</Typography>
      <Paper
        className="files-upload-container"
        variant="outlined"
        sx={{ p: 2, borderRadius: 2, maxHeight: 320, bgcolor: 'background.paper', boxShadow: 2, overflowY: 'auto', position: 'relative', borderColor: 'divider' }}
        onDragOver={handleDragOver}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onMouseMove={handleMouseMove}
      >
        {isDragging && (
          <div className="overlay">
            <div className="overlay-content" style={{ display: 'flex' }}>
              <CloudUpload style={{ width: 48, height: 48, marginRight: 16, color: '#fff' }} />
              <p className="overlay-text">{t('Component.FilesUpload.DropHere')}</p>
            </div>
          </div>
        )}
        <input id={name} name={name} type="file" multiple className="hidden" onChange={handleFileChange} accept={accept} />
        {(localFiles.length > 0 || files.length > 0) ? (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, p: 0.5 }}>
            <Box onClick={addMoreFiles} sx={{ width: 112, height: 112, flex: '0 0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 2, border: '2px dashed', borderColor: 'success.main', cursor: 'pointer' }}>
              <AddIcon sx={{ width: 32, height: 32, color: 'success.main' }} />
            </Box>
            {files.length > 0 && files.map((file, index) => renderThumbnail(file, index, true))}
            {localFiles.length > 0 && localFiles.map((file, index) => renderThumbnail(file, index))}
          </Box>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 120 }}>
            <InsertDriveFile sx={{ width: 32, height: 32 }} />
            <Typography variant="body2" sx={{ mt: 0.5 }}>
              <Box component="span" sx={{ color: 'primary.dark', cursor: 'pointer', fontWeight: 700 }} onClick={addMoreFiles}>{t('Component.FilesUpload.DropOrSelect')}</Box>
            </Typography>
          </Box>
        )}
      </Paper>
    </>
  );
});

export default FilesUpload;
