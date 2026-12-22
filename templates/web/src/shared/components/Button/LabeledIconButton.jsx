import { Button } from '@mui/material';
import { Icon } from '@/shared/components/Icon/Icon';

export function LabeledIconButton({
  id, text, icon, description, onClick, variant = 'contained', color = 'primary', size = 'small', position = 'start', ...props
}) {
  const adornment = icon ? <Icon name={icon} color="inherit" /> : null;
  return (
    <Button
      id={id}
      variant={variant}
      color={color}
      size={size}
      onClick={onClick}
      startIcon={position === 'start' ? adornment : null}
      endIcon={position === 'end' ? adornment : null}
      aria-label={description || text}
      {...props}
      sx={{ ml: 1, mr: 1, height: '40px', ...props.sx }}
    >
      {text}
    </Button>
  );
}
