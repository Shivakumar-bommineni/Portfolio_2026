import { Suspense } from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import ErrorBoundary from '@/components/feedback/ErrorBoundary';
import SystemStatus from '@/components/feedback/SystemStatus';
import LoginOpening from '@/features/auth/components/LoginOpening';
import { AuthProvider } from '@/context/AuthContext';
import { NotificationProvider } from '@/context/NotificationContext';
import { SocketProvider } from '@/context/SocketProvider';
import NotificationToast from '@/features/notifications/components/NotificationToast';
import ForceLogoutListener from '@/features/auth/components/ForceLogoutListener';
import AppRoutes from '@/routes/AppRoutes';
import PwaInstallPrompt from '@/components/pwa/PwaInstallPrompt';

/** A crash on one page stays on that page; going to another page clears it. */
function PageBoundary({ children }) {
  const { pathname } = useLocation();
  return <ErrorBoundary resetKey={pathname}>{children}</ErrorBoundary>;
}

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <SocketProvider>
          <BrowserRouter>
            <SystemStatus />
            <ForceLogoutListener />
            <ErrorBoundary fallback={null}>
              <LoginOpening />
              <NotificationToast />
              <PwaInstallPrompt />
            </ErrorBoundary>
            <PageBoundary>
              <Suspense fallback={<div className="full-loader"><div className="spinner" /></div>}>
                <AppRoutes />
              </Suspense>
            </PageBoundary>
          </BrowserRouter>
        </SocketProvider>
      </NotificationProvider>
    </AuthProvider>
  );
}
