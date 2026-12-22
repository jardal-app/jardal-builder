import * as SolidIcons from '@heroicons/react/20/solid';
import * as OutlineIcons from '@heroicons/react/24/outline';

export default function Icon({ name, outline = false, ...props }) {
  const Component = (outline ? OutlineIcons : SolidIcons)[name];
  return Component ? <Component {...props} /> : null;
}
