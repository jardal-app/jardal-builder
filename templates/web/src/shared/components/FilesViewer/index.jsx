import React from 'react';
import { Box, Paper, Typography } from '@mui/material';
import { InsertDriveFile, CloudDownload } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import "./FilesViewer.css";

const FilesViewer = ({ files = [], extraClass = "" }) => {
  const { t } = useTranslation();
  const truncateFileName = (name) => (name.length > 8 ? `${name.substring(0, 8)}...` : name);

  const renderThumbnail = (file, index) => {
    if (file.type?.startsWith('image/')) {
      return (
        <Box key={index} sx={{ position: 'relative', borderRadius: 2, boxShadow: 6, width: 112, height: 112 }}>
          <Box component="img" src={file.url} alt={file.name} sx={{ width: 112, height: 112, objectFit: 'cover', borderRadius: 2 }} />
          {renderFileDetails(file)}
        </Box>
      );
    }
    return (
      <Box key={index} sx={{ position: 'relative', borderRadius: 2, boxShadow: 6, width: 112, height: 112, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <InsertDriveFile sx={{ width: 112, height: 112, color: 'text.disabled', borderRadius: 2 }} />
        {renderFileDetails(file)}
      </Box>
    );
  };

  const renderFileDetails = (file) => (
    <>
      <Box sx={{ position: 'absolute', bottom: 0, width: '100%', bgcolor: 'rgba(107,114,128,0.5)', color: '#fff', fontSize: 12, px: 0.5, borderBottomLeftRadius: 8, borderBottomRightRadius: 8 }}>
        {truncateFileName(file.name)}
      </Box>
      <Box
        component="a"
        href={file.url}
        download
        target="_blank"
        rel="noreferrer"
        sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'rgba(34,197,94,0.8)', borderRadius: '999px', '&:hover': { bgcolor: '#fff' } }}
      >
        <CloudDownload sx={{ width: 40, height: 40, p: 1, color: '#fff', '&:hover': { color: 'success.main' } }} />
      </Box>
    </>
  );

  return (
    <Paper
      className={"files-upload-container " + extraClass}
      variant="outlined"
      sx={{ p: 1, borderRadius: 2, bgcolor: 'background.paper', boxShadow: 2, overflowY: 'auto', maxHeight: 320, position: 'relative', borderColor: 'divider' }}
    >
      {files.length > 0 ? (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {files.map((file, index) => renderThumbnail(file, index))}
        </Box>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', py: 2 }}>
          <InsertDriveFile sx={{ width: 32, height: 32 }} />
          <Typography variant="body2">{t('Component.FilesViewer.Empty')}</Typography>
        </Box>
      )}
    </Paper>
  );
};

export default FilesViewer;
