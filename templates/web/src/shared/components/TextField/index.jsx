import { TextField as TextFieldMui, InputAdornment } from '@mui/material';
import Icon from '@/shared/components/Icon';
import './styles.css';

export default function TextField({
  label,
  name,
  type = 'text',
  value,
  onChange,
  required = false,
  minLength,
  maxLength,
  placeholder,
  autoComplete,
  disabled = false,
  leftIcon,
  uppercase = false,
  inputClassName = '',
  containerClassName = '',
  variant = 'standard',
  color = 'primary',
  pattern,
  min,
  max,
  step,
  readOnly = false,
  inputSx = {},
  htmlInputProps = {},
  inputSlotProps = {},
  multiline = false,
  rows,
  minRows,
  maxRows
}) {
  const defaultInputSx = {
    '&:before': { borderBottomStyle: 'solid' },
    '&.Mui-disabled:before': { borderBottomStyle: 'solid' },
    '&:hover:not(.Mui-disabled):before': { borderBottomWidth: 1 }
  };

  const startAdornment = leftIcon ? (
    <InputAdornment position="start">
      <Icon name={leftIcon} className="h-5 w-5 text-gray-400" />
    </InputAdornment>
  ) : undefined;

  const shouldShrink = type === 'date' || type === 'datetime-local' || type === 'time';

  return (
    <div className={containerClassName}>
      <TextFieldMui
        id={name}
        name={name}
        type={type}
        label={label}
        value={value ?? ''}
        onChange={onChange}
        required={required}
        placeholder={placeholder}
        disabled={disabled}
        fullWidth
        variant={variant}
        color={color}
        size="small"
        multiline={multiline}
        {...(rows ? { rows } : {})}
        {...(minRows ? { minRows } : {})}
        {...(maxRows ? { maxRows } : {})}
        slotProps={{
          input: {
            startAdornment,
            sx: { ...defaultInputSx, ...inputSx },
            ...inputSlotProps
          },
          inputLabel: shouldShrink ? { shrink: true } : undefined,
          htmlInput: {
            minLength,
            maxLength,
            autoComplete,
            ...(multiline ? {} : { pattern, min, max, step }),
            readOnly,
            className: `${uppercase ? 'uppercase' : ''} ${inputClassName}`.trim(),
            ...htmlInputProps
          }
        }}
      />
    </div>
  );
}
