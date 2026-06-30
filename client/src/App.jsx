import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';

const HomePage = lazy(() => import('./pages/HomePage'));
const Screen = lazy(() => import('./pages/Screen'));
const ReactPanel = lazy(() => import('./pages/ReactPanel'));
const HostPage = lazy(() => import('./pages/HostPage'));

function Loading() {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#0a0a0f',
      color: '#8888a0',
      fontFamily: 'system-ui, sans-serif',
    }}>
      Загрузка…
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/room/:roomId" element={<Screen />} />
            <Route path="/room/:roomId/input" element={<ReactPanel />} />
            <Route path="/room/:roomId/host/:hostToken" element={<HostPage />} />
            <Route path="/screen" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
