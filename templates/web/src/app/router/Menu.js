import { moduleNavigation } from './menu.generated';

const withPermissions = section => ({ ...section, permissions: section.children.map(child => child.permissions) });

export const navigation = [
  { name: 'Common.Home', icon: 'HomeIcon', href: '/dashboard' },
  ...moduleNavigation.map(withPermissions)
];

export const adminNavigation = [
  withPermissions({
    name: 'Common.UserManagement',
    icon: 'UsersIcon',
    children: [
      { name: 'Modules.user.Title', href: 'user/list', icon: 'UserIcon', permissions: ['read_user'] },
      { name: 'Modules.group.Title', href: 'group/list', icon: 'KeyIcon', permissions: ['read_group'] }
    ]
  })
];
