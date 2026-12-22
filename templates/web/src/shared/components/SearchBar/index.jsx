import { useEffect, useRef, useState } from 'react';
import { Box, FormControl, MenuItem, Select, Switch, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { LabeledIconButton } from '../Button/LabeledIconButton';

const COMPARABLE = new Set(['number', 'date', 'datetime-local']);
const CONDITIONS = [['equal', '='], ['greater', '>'], ['less', '<'], ['greaterOrEqual', '≥'], ['lessOrEqual', '≤']];

export default function SearchBar({ fields = [], search }) {
  const { t } = useTranslation();
  const [field, setField] = useState('all');
  const [value, setValue] = useState('');
  const [condition, setCondition] = useState('equal');
  const dirty = useRef(false);

  const options = [{ id: 'all', name: t('Component.Common.AllFields'), type: 'string' }, ...fields];
  const type = options.find(option => option.id === field)?.type ?? 'string';

  const submit = () => {
    const text = typeof value === 'string' ? value.trim() : value;
    if (text === '') search({});
    else search({ [field]: COMPARABLE.has(type) ? { value: text, value_condition: condition } : text });
  };

  // Debounced here so the search always runs with what is currently typed.
  useEffect(() => {
    if (!dirty.current) return undefined;
    const timer = setTimeout(submit, 500);
    return () => clearTimeout(timer);
  }, [value, condition]);

  const change = next => {
    dirty.current = true;
    setValue(next);
  };

  const changeField = next => {
    dirty.current = false;
    setField(next);
    setValue(options.find(option => option.id === next)?.type === 'boolean' ? false : '');
  };

  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'stretch', gap: '5px', mt: { xs: 2, sm: 0 } }}>
      <FormControl size="small" sx={{ minWidth: { xs: 100, sm: 240 } }}>
        <Select value={field} onChange={event => changeField(event.target.value)}>
          {options.map(option => (
            <MenuItem key={option.id} value={option.id}>{option.name}</MenuItem>
          ))}
        </Select>
      </FormControl>

      {COMPARABLE.has(type) && (
        <FormControl size="small" sx={{ minWidth: 56 }}>
          <Select value={condition} onChange={event => { dirty.current = true; setCondition(event.target.value); }}>
            {CONDITIONS.map(([key, symbol]) => (
              <MenuItem key={key} value={key}>{symbol}</MenuItem>
            ))}
          </Select>
        </FormControl>
      )}

      {type === 'boolean' ? (
        <Switch checked={Boolean(value)} onChange={event => change(event.target.checked)} sx={{ alignSelf: 'center' }} />
      ) : (
        <TextField
          type={type === 'string' ? 'text' : type}
          placeholder={t('Component.Search.Placeholder')}
          value={value}
          onChange={event => change(event.target.value)}
          onKeyDown={event => event.key === 'Enter' && submit()}
          size="small"
          sx={{ minWidth: 220 }}
        />
      )}

      <LabeledIconButton
        id="search_id"
        text={t('Component.Search.Button')}
        icon="Search"
        onClick={submit}
        sx={{ height: 'auto' }}
      />
    </Box>
  );
}
