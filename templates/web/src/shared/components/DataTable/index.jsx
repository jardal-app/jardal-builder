import React, { useCallback, useMemo } from 'react';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Button, Box } from '@mui/material';
import { ArrowUpward, ArrowDownward, UnfoldMore } from '@mui/icons-material';
import BadgeBool from '@/shared/components/BadgeBool';
import MapThumbnail from '@/shared/components/MapThumbnail';
import FilesViewer from '@/shared/components/FilesViewer';
import { useTranslation } from 'react-i18next';
import { formatDate, formatDateTime } from '@/shared/utils/format';
import './dataTable.css';

const getProp = (obj, path, fallback = undefined) =>
  (path || '').split('.').reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : fallback), obj);

const resolveSortIcon = order => {
  if (order === 1) return ArrowUpward;
  if (order === -1) return ArrowDownward;
  return UnfoldMore;
};

const renderCellContent = ({ column, row, rowIndex, rowNumberOffset }) => {
  if (typeof column.render === 'function') return column.render(row, rowIndex);

  switch (column.type) {
    case 'index':
      return <span>{rowNumberOffset + rowIndex + 1}</span>;
    case 'map': {
      const value = column.field ? getProp(row, column.field) : null;
      const lat = value?.latitude ?? value?.lat ?? null;
      const lon = value?.longitude ?? value?.lng ?? value?.lon ?? null;
      return lat && lon ? <MapThumbnail latitude={lat} longitude={lon} showCoords /> : '';
    }
    case 'boolean': {
      const value = column.field ? getProp(row, column.field) : false;
      return <BadgeBool value={!!value} />;
    }
    case 'file': {
      const raw = column.field ? getProp(row, column.field) : null;
      const files = Array.isArray(raw) ? raw : (raw ? [raw] : []);
      return files.length ? <FilesViewer files={files} extraClass="max-h-36" /> : '';
    }
    case 'date': {
      return formatDate(column.field ? getProp(row, column.field) : null);
    }
    case 'datetime': {
      const value = column.field ? getProp(row, column.field) : null;
      return formatDateTime(value);
    }
    default: {
      const value = column.field ? getProp(row, column.field) : '';
      return value ?? '';
    }
  }
};

const HEADER_SX = sticky => ({
  fontWeight: 600,
  fontSize: '0.75rem',
  color: 'grey.900',
  whiteSpace: 'nowrap',
  px: 1.5,
  py: 1.5,
  ...(sticky && { position: 'sticky', top: 0, zIndex: 1, bgcolor: 'grey.50' })
});

const HEADER_LABEL_SX = {
  minWidth: 0,
  p: 0,
  gap: 0.5,
  fontSize: '0.75rem',
  fontWeight: 600,
  color: '#667085',
  textTransform: 'none',
  display: 'inline-flex',
  alignItems: 'center'
};

const SORT_ICON_SX = { fontSize: 18 };

const CELL_SX = {
  fontSize: '0.875rem',
  color: 'grey.700',
  px: 1.5,
  py: 1
};

export default function DataTable({
  columns = [],
  data = [],
  sort = null,
  onSort,
  renderActions,
  emptyMessage,
  rowNumberOffset = 0,
  stickyHeader = true,
  className = ''
}) {
  const { t } = useTranslation();
  const hasActions = typeof renderActions === 'function';
  const emptyColSpan = useMemo(() => columns.length + (hasActions ? 1 : 0), [columns.length, hasActions]);

  const handleSort = useCallback(
    field => {
      if (onSort && field) onSort(field);
    },
    [onSort]
  );

  return (
    <TableContainer component={Paper} elevation={0} className={`wrapper-table overflow-auto ${className}`}>
      <Table size="small" stickyHeader={stickyHeader} className="min-w-full divide-y divide-gray-300">
        <TableHead className="table-head">
          <TableRow>
            {columns.map((column, colIdx) => {
              const isSortable = Boolean(column.sortable && column.field && onSort);
              const currentOrder = column.field ? sort?.[column.field] : undefined;
              const SortIcon = resolveSortIcon(currentOrder);

              return (
                <TableCell
                  key={`${column.header}-${colIdx}`}
                  sx={HEADER_SX(stickyHeader)}
                  className={column.className || ''}
                  component="th"
                  scope="col"
                >
                  {isSortable ? (
                    <Button
                      onClick={() => handleSort(column.field)}
                      size="small"
                      variant="text"
                      endIcon={<SortIcon sx={SORT_ICON_SX} />}
                      sx={HEADER_LABEL_SX}
                    >
                      {column.header}
                    </Button>
                  ) : (
                    <Box component="span" sx={HEADER_LABEL_SX}>
                      {column.header}
                    </Box>
                  )}
                </TableCell>
              );
            })}

            {hasActions && (
              <TableCell sx={HEADER_SX(stickyHeader)} className="w-1/12">
                {t('Common.Table.Actions')}
              </TableCell>
            )}
          </TableRow>
        </TableHead>

        <TableBody className="table-body">
          {data && data.length ? (
            data.map((row, rowIdx) => (
              <TableRow
                key={row._id || rowIdx}
                className="even:bg-gray-50"
                hover
                sx={{ '&:nth-of-type(even)': { bgcolor: 'grey.50' } }}
              >
                {columns.map((column, cellIdx) => (
                  <TableCell key={`${row._id || rowIdx}-${cellIdx}`} sx={CELL_SX} className={column.className || ''}>
                    {renderCellContent({ column, row, rowIndex: rowIdx, rowNumberOffset })}
                  </TableCell>
                ))}

                {hasActions && (
                  <TableCell sx={{ ...CELL_SX, textAlign: 'center' }}>{renderActions(row, rowIdx)}</TableCell>
                )}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={emptyColSpan} sx={{ ...CELL_SX, textAlign: 'center', color: 'grey.500' }}>
                {emptyMessage ?? t('Common.Table.Empty')}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
