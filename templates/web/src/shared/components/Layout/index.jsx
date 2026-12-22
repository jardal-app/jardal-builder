import { useCallback } from 'react';
import { useSelector } from 'react-redux';
import { Outlet } from 'react-router-dom';
import { adminNavigation, navigation } from '@/app/router/Menu';
import { selectUser } from '@/app/store/store.selectors';
import { hasMenuPermissions, hasPermissions } from '@/app/store/store.slice';
import SideMenu from '../SideMenu';

export default function Layout() {
  const user = useSelector(selectUser);
  const checkPermissions = useCallback(permissions => hasPermissions(user, permissions), [user]);
  const checkPermissionsMenu = useCallback(permissions => hasMenuPermissions(user, permissions), [user]);

  return (
    <div className="min-h-screen flex overflow-hidden mx-auto ml-4">
      <SideMenu
        navigation={navigation}
        adminNavigation={adminNavigation}
        checkPermissions={checkPermissions}
        checkPermissionsMenu={checkPermissionsMenu}
      />
      <main className="flex-1 max-w-full overflow-hidden px-3">
        <Outlet />
      </main>
    </div>
  );
}
