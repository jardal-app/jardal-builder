import { createBrowserRouter, Navigate } from 'react-router-dom';
import App from '@/App';
import Private from '@/features/Private';
import Home from '@/features/Private/Home';
import Profile from '@/features/Private/Profile';
import Login from '@/features/Public/Login';
import NotFound from '@/features/Public/NotFound';
import Layout from '@/shared/components/Layout';
import Page from './Page';
import { moduleRoutes } from './modules.generated';

const router = createBrowserRouter([
  {
    element: <App />,
    children: [
      { path: '/', element: <Navigate to="/dashboard" replace /> },
      { path: '/login', element: <Login /> },
      {
        element: <Private />,
        children: [
          {
            path: '/dashboard',
            element: <Layout />,
            children: [
              { index: true, element: <Home /> },
              { path: 'user/profile', element: <Page Component={Profile} /> },
              ...moduleRoutes
            ]
          }
        ]
      },
      { path: '*', element: <NotFound /> }
    ]
  }
]);

export default router;
