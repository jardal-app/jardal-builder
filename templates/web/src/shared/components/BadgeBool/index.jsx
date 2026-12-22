import { Chip } from '@mui/material';
import { useTranslation } from 'react-i18next';
import './BadgeBool.css';

export default function BadgeBool({ value, trueLabel, falseLabel, size = 'small' }) {
  const { t } = useTranslation();
  const isTrue = Boolean(value);
  return (
    <Chip
      label={isTrue ? trueLabel ?? t('Common.Yes') : falseLabel ?? t('Common.No')}
      size={size}
      className={`badge-bool badge-bool--${isTrue ? 'green' : 'red'}`}
    />
  );
}
