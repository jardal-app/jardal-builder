import { Suspense } from 'react';
import Loading from '@/shared/components/Loading';
import PermissionCheck from '@/shared/components/PermissionCheck';

export default function Page({ Component, permissions = [] }) {
  return (
    <PermissionCheck permissions={permissions}>
      <Suspense fallback={<Loading />}>
        <Component />
      </Suspense>
    </PermissionCheck>
  );
}
