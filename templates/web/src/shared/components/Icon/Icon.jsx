import { Add, ArrowBack, Delete, Print, Search, Update } from '@mui/icons-material';

// Listed one by one so the bundle does not carry every Material icon.
const ICONS = { Add, ArrowBack, Delete, Print, Search, Update };

export function Icon({ name, color = 'primary', fontSize = 'medium', sx }) {
  const MuiIcon = ICONS[name];
  return MuiIcon ? <MuiIcon color={color} fontSize={fontSize} sx={sx} /> : null;
}
