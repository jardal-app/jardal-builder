import React, { useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Box,
  Stack,
  Typography,
  FormControl,
  Select,
  MenuItem,
  Pagination as MuiPagination,
  PaginationItem
} from '@mui/material';

export default function PaginationMui({
  page,
  maxPage,
  total,
  limit,
  setLimit,
  onPrev,
  onNext,
  onGoTo,
  entriesOptions = [{ _id: 10, name: '10' }],
  siblingCount = 1,
  boundaryCount = 1,
}) {
  const { t } = useTranslation();
  const pageSizeOptions = useMemo(
    () => entriesOptions.map(opt => ({ value: opt._id, label: opt.name })),
    [entriesOptions]
  );

  const firstItemIndex = useMemo(() => (total === 0 ? 0 : (page - 1) * limit + 1), [page, limit, total]);

  const lastItemIndex = useMemo(
    () => (page === maxPage ? total : Math.min(page * limit, total)),
    [page, maxPage, limit, total]
  );

  const goToPage = useCallback(
    nextPage => {
      const isInvalid =
        !nextPage || typeof nextPage !== 'number' || nextPage === page || nextPage < 1 || nextPage > maxPage;

      if (isInvalid) return;

      if (typeof onGoTo === 'function') {
        onGoTo(nextPage);
        return;
      }

      if (nextPage > page) {
        for (let current = page; current < nextPage; current += 1) {
          onNext && onNext();
        }
      } else {
        for (let current = page; current > nextPage; current -= 1) {
          onPrev && onPrev();
        }
      }
    },
    [page, maxPage, onPrev, onNext, onGoTo]
  );

  const handleChangePage = (_, targetPage) => goToPage(targetPage);

  const handleChangePageSize = event => {
    const numericValue = Number(event.target.value);
    if (!Number.isNaN(numericValue) && numericValue > 0) {
      setLimit(numericValue);
    }
  };

  const safeTotalPages = Math.max(1, maxPage || 1);
  const safeCurrentPage = Math.min(Math.max(1, page || 1), safeTotalPages);

  return (
    <Box component="nav" aria-label={t('Component.Pagination.Label')} sx={{ py: 1.5, mt: 1 }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        justifyContent="space-between"
        spacing={2}
      >
        <Stack direction="row" alignItems="center" spacing={2}>
          <Typography variant="body2" color="text.secondary">
            <Typography component="span" variant="body2" fontWeight={600}>
              {firstItemIndex}
            </Typography>
            {' – '}
            <Typography component="span" variant="body2" fontWeight={600}>
              {lastItemIndex}
            </Typography>
            {` ${t('Component.Pagination.Of')} `}
            <Typography component="span" variant="body2" fontWeight={600}>
              {total}
            </Typography>
          </Typography>

          <FormControl size="small" variant="outlined">
            <Select
              value={limit}
              onChange={handleChangePageSize}
              displayEmpty
              inputProps={{ 'aria-label': t('Component.Pagination.PerPage') }}
            >
              {pageSizeOptions.map(option => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>

        <MuiPagination
          count={safeTotalPages}
          page={safeCurrentPage}
          onChange={handleChangePage}
          siblingCount={siblingCount}
          boundaryCount={boundaryCount}
          showFirstButton
          showLastButton
          color="primary"
          variant="outlined"
          shape="rounded"
          renderItem={item => (
            <PaginationItem
              {...item}
              sx={{
                '&.Mui-selected': {
                  bgcolor: 'primary.main',
                  color: 'primary.contrastText',
                  borderColor: 'primary.main',
                  '&:hover': { bgcolor: 'primary.dark' }
                }
              }}
            />
          )}
        />
      </Stack>
    </Box>
  );
}
