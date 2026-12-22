import { useEffect, useMemo, useState } from 'react';
import { CssBaseline } from '@mui/material';
import { ThemeProvider, responsiveFontSizes } from '@mui/material/styles';
import { useSelector } from 'react-redux';
import { Outlet } from 'react-router-dom';
import Loading from '@/shared/components/Loading';
import Overlay from '@/shared/components/Overlay';
import { selectLoading } from './app/store/store.selectors';
import { createAppTheme } from './theme';

function App() {
  const loading = useSelector(selectLoading);
  const [showSpinner, setShowSpinner] = useState(false);
  const theme = useMemo(() => responsiveFontSizes(createAppTheme()), []);

  useEffect(() => {
    if (!loading) {
      setShowSpinner(false);
      return undefined;
    }
    // Block input at once but only show the spinner for slow requests.
    const timer = setTimeout(() => setShowSpinner(true), 600);
    return () => clearTimeout(timer);
  }, [loading]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {loading && <Overlay />}
      {showSpinner && <Loading />}
      <Outlet />
    </ThemeProvider>
  );
}

export default App;
