import { Link } from 'react-router-dom';
import Icon from '@/shared/components/Icon';

export default function BackButton({ to = '..', className = '' }) {
  return (
    <Link to={to} className={'inline-flex items-center justify-center rounded-md bg-transparent ' + className}>
      <Icon name="ChevronLeftIcon" className="2xl:h-6 2xl:w-6 sm:mr-2 mr-1 sm:h-5 sm:w-5 h-4 w-4" />
    </Link>
  );
}
