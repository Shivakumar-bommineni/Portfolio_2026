import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import ErrorBoundary from '@/components/feedback/ErrorBoundary';
import SystemStatus from '@/components/feedback/SystemStatus';
import LoginOpening from '@/features/auth/components/LoginOpening';
import SingleTab from '@/components/feedback/SingleTab';
import ConfirmDialog from '@/components/feedback/ConfirmDialog';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { NotificationProvider } from '@/context/NotificationContext';
import { SocketProvider } from '@/context/SocketProvider';
import NotificationToast from '@/features/notifications/components/NotificationToast';
import ForceLogoutListener from '@/features/auth/components/ForceLogoutListener';
import AppRoutes from '@/routes/AppRoutes';
import { markOwnDevice } from '@/utils/countVisit';
import '@/utils/unsaved'; // must listen for Back before the router does
import PwaInstallPrompt from '@/components/pwa/PwaInstallPrompt';

// Only for the owner after login, so visitors never download it
const BottomTabBar = lazy(() => import('@/layouts/tabbar/BottomTabBar'));
const SearchDialog = lazy(() => import('@/features/search/SearchDialog'));
const TextTips = lazy(() => import('@/layouts/TextTips'));
function WorkspaceParts() {
  const { user } = useAuth();
  useEffect(() => { if (user) markOwnDevice(); }, [user]);
  return user ? <Suspense fallback={null}><BottomTabBar /><TextTips /><SearchDialog /></Suspense> : null;
}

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
          {/* false: a page change happens at once. Otherwise signing out shows the login page before the portfolio */}
          <BrowserRouter useTransitions={false}>
            <SystemStatus />
            <ForceLogoutListener />
            <ErrorBoundary fallback={null}>
              <LoginOpening />
              <NotificationToast />
              <PwaInstallPrompt />
              <ConfirmDialog />
            </ErrorBoundary>
            <ErrorBoundary fallback={null}><WorkspaceParts /></ErrorBoundary>
            <PageBoundary>
              <Suspense fallback={<div className="full-loader"><div className="spinner" /></div>}>
                <SingleTab><AppRoutes /></SingleTab>
              </Suspense>
            </PageBoundary>
          </BrowserRouter>
        </SocketProvider>
      </NotificationProvider>
    </AuthProvider>
  );
}
