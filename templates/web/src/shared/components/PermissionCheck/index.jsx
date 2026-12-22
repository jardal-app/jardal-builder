import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import { selectUser } from '@/app/store/store.selectors';
import { hasPermissions } from '@/app/store/store.slice';
import Error from '../Error';

function PermissionCheck({ permissions, children }) {
  const { t } = useTranslation();
  const user = useSelector(selectUser);
  if (hasPermissions(user, permissions)) return children;
  return <Error title={t('Access.Title')} errors={[t('Access.Message')]} />;
}

export default PermissionCheck;
