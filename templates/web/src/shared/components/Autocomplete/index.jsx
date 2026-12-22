import { useMemo, useState } from 'react';
import MuiAutocomplete, { createFilterOptions } from '@mui/material/Autocomplete';
import { TextField, Box } from '@mui/material';
import { ExpandMore, Check } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';

export default function Autocomplete({
  label,
  options = [],
  fields = ['name'],
  value,
  setValue,
  className = '',
  variant = 'standard',
  color = 'primary',
  size = 'small',
  inputSx = {},
  htmlInputProps = {},
}) {
  const { t } = useTranslation();
  const [inputValue, setInputValue] = useState('');
  // Callers pass a new array on every render; its content is what matters.
  const fieldKey = fields.join('|');

  const normalized = useMemo(() => {
    return options.map((opt) => {
      const isObj = typeof opt === 'object' && opt !== null;
      const id = isObj && Object.prototype.hasOwnProperty.call(opt, '_id') ? opt._id : null;
      const parts = isObj ? fields.map((f) => (opt?.[f] ?? '')).filter(Boolean) : [String(opt)];
      const labelText = parts.join(' - ');
      const searchKey = parts.join(' ');
      return {
        __raw: opt,
        _id: id,
        __label: labelText,
        __searchKey: searchKey,
      };
    });
  }, [options, fieldKey]);

  const selected = useMemo(() => {
    if (value == null) return null;
    return normalized.find((n) => (n._id != null ? n._id === value : n.__raw === value)) ?? null;
  }, [value, normalized]);

  const filterOptions = useMemo(
    () => createFilterOptions({ stringify: (option) => option.__searchKey }),
    []
  );

  // Mismo look de subrayado que tu TextField personalizado
  const defaultUnderlineSx = {
    '&:before': { borderBottomStyle: 'solid' },
    '&.Mui-disabled:before': { borderBottomStyle: 'solid' },
    '&:hover:not(.Mui-disabled):before': { borderBottomWidth: 1 },
  };

  return (
    <MuiAutocomplete
      options={normalized}
      value={selected}
      onChange={(_, newValue) => {
        if (!newValue) return setValue(null);
        setValue(newValue._id != null ? newValue._id : newValue.__raw);
      }}
      inputValue={inputValue}
      onInputChange={(_, v) => setInputValue(v)}
      filterOptions={filterOptions}
      getOptionLabel={(option) => option.__label || ''}
      isOptionEqualToValue={(option, val) =>
        option?._id != null && val?._id != null
          ? option._id === val._id
          : option?.__raw === val?.__raw
      }
      noOptionsText={t('Component.Common.NoOptions')}
      popupIcon={<ExpandMore />}     // ícono chevron correcto
      forcePopupIcon
      fullWidth
      // Solo props de slots del Autocomplete (no tocamos handlers internos)
      slotProps={{
        paper: { sx: { mt: 0.5 } },
        listbox: { sx: { maxHeight: 240 } },
        popper: { sx: { zIndex: (t) => t.zIndex.modal } },
      }}
      renderOption={(props, option, state) => (
        <li {...props}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: '100%' }}>
            {state.selected && <Check fontSize="small" />}
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{option.__label}</span>
          </Box>
        </li>
      )}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          className={className}
          size={size}
          variant={variant}
          color={color}
          fullWidth
          // MUY IMPORTANTE: **mergear** InputProps e inputProps de `params`
          InputProps={{
            ...params.InputProps,
            sx: {
              ...defaultUnderlineSx,
              ...(params.InputProps?.sx || {}),
              ...inputSx,
            },
          }}
          inputProps={{
            ...params.inputProps,
            ...htmlInputProps,
          }}
        />
      )}
      autoComplete
      includeInputInList={false}
      clearOnBlur={false}
      blurOnSelect={false}
      disableCloseOnSelect={false}
    />
  );
}
